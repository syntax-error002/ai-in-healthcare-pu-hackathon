import base64
import logging
from collections import Counter
from dataclasses import dataclass

import cv2
import numpy as np
from skimage.feature import graycomatrix, graycoprops
from sklearn.cluster import KMeans

logger = logging.getLogger("cropdoctor.processor")

IMAGE_SIZE = 512
MIN_LEAF_PIXELS = 1_000
MAX_CLUSTER_PIXELS = 35_000
RANDOM_STATE = 42


class ImageProcessingError(Exception):
    """Raised when an uploaded image cannot be diagnosed safely."""


@dataclass(frozen=True)
class TextureMetrics:
    contrast: float
    homogeneity: float


def read_image(image_bytes: bytes) -> np.ndarray:
    nparr = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if image is None:
        raise ImageProcessingError("Uploaded file could not be decoded as an image")

    return cv2.resize(image, (IMAGE_SIZE, IMAGE_SIZE), interpolation=cv2.INTER_AREA)


def _clean_mask(mask: np.ndarray) -> np.ndarray:
    kernel = np.ones((5, 5), np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel, iterations=1)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel, iterations=2)
    return mask.astype("uint8")


def _fallback_hsv_mask(image: np.ndarray) -> np.ndarray:
    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)

    plant_mask = cv2.inRange(hsv, np.array([5, 35, 35]), np.array([95, 255, 255]))
    purple_mask = cv2.inRange(hsv, np.array([120, 30, 25]), np.array([175, 255, 220]))
    mask = cv2.bitwise_or(plant_mask, purple_mask)

    return _clean_mask(mask // 255)


def isolate_leaf(image: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    mask = np.zeros(image.shape[:2], np.uint8)
    bgd_model = np.zeros((1, 65), np.float64)
    fgd_model = np.zeros((1, 65), np.float64)
    rect = (40, 40, IMAGE_SIZE - 80, IMAGE_SIZE - 80)

    try:
        cv2.grabCut(image, mask, rect, bgd_model, fgd_model, 3, cv2.GC_INIT_WITH_RECT)
        leaf_mask = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 1, 0)
        leaf_mask = _clean_mask(leaf_mask)
    except cv2.error as exc:
        logger.info("GrabCut failed, falling back to HSV mask: %s", exc)
        leaf_mask = _fallback_hsv_mask(image)

    if int(np.sum(leaf_mask)) < MIN_LEAF_PIXELS:
        leaf_mask = _fallback_hsv_mask(image)

    leaf_only = image * leaf_mask[:, :, np.newaxis]
    return leaf_only, leaf_mask


def analyze_texture(gray_image: np.ndarray, mask: np.ndarray) -> TextureMetrics:
    coords = cv2.findNonZero(mask)
    if coords is None:
        return TextureMetrics(contrast=0.0, homogeneity=0.0)

    x, y, w, h = cv2.boundingRect(coords)
    roi = gray_image[y : y + h, x : x + w]

    if roi.size == 0:
        return TextureMetrics(contrast=0.0, homogeneity=0.0)

    small_roi = cv2.resize(roi, (128, 128), interpolation=cv2.INTER_AREA)
    glcm = graycomatrix(
        small_roi,
        distances=[1],
        angles=[0],
        levels=256,
        symmetric=True,
        normed=True,
    )

    return TextureMetrics(
        contrast=float(graycoprops(glcm, "contrast")[0, 0]),
        homogeneity=float(graycoprops(glcm, "homogeneity")[0, 0]),
    )


def _sample_pixels(pixels: np.ndarray) -> np.ndarray:
    if len(pixels) <= MAX_CLUSTER_PIXELS:
        return pixels

    rng = np.random.default_rng(RANDOM_STATE)
    sample_indexes = rng.choice(len(pixels), MAX_CLUSTER_PIXELS, replace=False)
    return pixels[sample_indexes]


def analyze_lab_colors(image: np.ndarray, mask: np.ndarray) -> tuple[dict[str, float], np.ndarray]:
    lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
    masked_data = lab[mask == 1].reshape(-1, 3)

    analysis = {"Green": 0.0, "Yellow": 0.0, "Purple": 0.0, "Brown": 0.0}
    if len(masked_data) == 0:
        return analysis, np.zeros_like(image)

    sample = _sample_pixels(masked_data)
    unique_count = len(np.unique(sample, axis=0))
    cluster_count = max(1, min(4, unique_count))

    kmeans = KMeans(n_clusters=cluster_count, random_state=RANDOM_STATE, n_init=10)
    kmeans.fit(sample)
    labels = kmeans.predict(masked_data)
    centers = kmeans.cluster_centers_
    counts = Counter(labels)
    total_pixels = max(1, sum(counts.values()))

    segmented_lab = np.zeros_like(lab)
    full_labels = np.full(mask.shape, -1, dtype=int)
    full_labels[mask == 1] = labels

    for label_idx, center in enumerate(centers):
        segmented_lab[full_labels == label_idx] = np.clip(center, 0, 255)

    segmented_bgr = cv2.cvtColor(segmented_lab, cv2.COLOR_LAB2BGR)

    for label_idx, center in enumerate(centers):
        lightness, green_red, blue_yellow = center
        pct = (counts[label_idx] / total_pixels) * 100

        if lightness < 65:
            analysis["Brown"] += pct
        elif blue_yellow > 150:
            analysis["Yellow"] += pct
        elif green_red > 140:
            analysis["Purple"] += pct
        elif green_red < 122:
            analysis["Green"] += pct
        else:
            analysis["Brown"] += pct

    return {key: round(value, 1) for key, value in analysis.items()}, segmented_bgr


def image_to_base64(image: np.ndarray) -> str:
    ok, buffer = cv2.imencode(".jpg", image, [int(cv2.IMWRITE_JPEG_QUALITY), 82])
    if not ok:
        raise ImageProcessingError("Could not encode diagnostic image")

    return base64.b64encode(buffer).decode("utf-8")


def diagnose_leaf(image_bytes: bytes) -> dict:
    original = read_image(image_bytes)
    _, mask = isolate_leaf(original)

    leaf_pixels = int(np.sum(mask))
    if leaf_pixels < MIN_LEAF_PIXELS:
        return {
            "diagnosis": "No Leaf Detected",
            "confidence": 0.0,
            "analysis": {"Green": 0.0, "Yellow": 0.0, "Purple": 0.0, "Brown": 0.0},
            "description": "Please center a leaf in the camera frame and try again.",
            "segmented_image": "",
            "metrics": {
                "texture_contrast": 0.0,
                "texture_homogeneity": 0.0,
                "leaf_area_coverage": "0.0%",
            },
        }

    gray = cv2.cvtColor(original, cv2.COLOR_BGR2GRAY)
    texture = analyze_texture(gray, mask)
    color_analysis, segmented_image = analyze_lab_colors(original, mask)

    diagnosis = "Healthy"
    confidence = min(99.0, 70.0 + color_analysis["Green"] * 0.25 + texture.homogeneity * 15)
    description = "Phytopathology indicators are nominal."

    if color_analysis["Purple"] > 5.0:
        diagnosis = "Phosphorus Deficiency"
        confidence = min(99.0, 86.0 + color_analysis["Purple"] * 0.4)
        description = (
            f"Anthocyanin-like purple tissue detected over "
            f"{color_analysis['Purple']:.1f}% of the leaf area."
        )
    elif color_analysis["Yellow"] > 15.0:
        diagnosis = "Nitrogen Deficiency"
        confidence = min(98.0, 84.0 + color_analysis["Yellow"] * 0.25)
        description = (
            f"Chlorotic yellow tissue detected over "
            f"{color_analysis['Yellow']:.1f}% of the leaf area."
        )
        if texture.contrast > 500:
            description += " Interveinal texture contrast suggests possible iron chlorosis."
    elif color_analysis["Brown"] > 10.0:
        diagnosis = "Potassium Deficiency"
        confidence = min(98.0, 82.0 + color_analysis["Brown"] * 0.25)
        description = (
            f"Necrotic brown tissue detected over "
            f"{color_analysis['Brown']:.1f}% of the leaf area."
        )

    return {
        "diagnosis": diagnosis,
        "confidence": round(confidence, 1),
        "description": description,
        "analysis": color_analysis,
        "segmented_image": image_to_base64(segmented_image),
        "metrics": {
            "texture_contrast": round(texture.contrast, 2),
            "texture_homogeneity": round(texture.homogeneity, 4),
            "leaf_area_coverage": f"{round((leaf_pixels / (IMAGE_SIZE * IMAGE_SIZE)) * 100, 1)}%",
        },
    }
