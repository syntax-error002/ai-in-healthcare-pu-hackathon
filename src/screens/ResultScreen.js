import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Switch, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

const { width } = Dimensions.get('window');

export default function ResultScreen({ route, navigation }) {
    const { result, imageUri } = route.params || {};
    const [showSegmented, setShowSegmented] = useState(false);

    const segmentedUri = result?.segmented_image ? `data:image/jpeg;base64,${result.segmented_image}` : null;
    const displayImage = showSegmented && result?.segmented_image ? segmentedUri : imageUri;

    const getAdvice = (diagnosis) => {
        const advice = {
            "Nitrogen Deficiency": "ACTION: Apply Nitrogen-rich fertilizers (Urea).\nOBSERVATION: Chlorosis in older leaves.",
            "Phosphorus Deficiency": "ACTION: Apply Phosphate fertilizers.\nOBSERVATION: Dark green/purple discoloration.",
            "Potassium Deficiency": "ACTION: Apply Potash. Improve soil moisture.\nOBSERVATION: Necrosis at leaf edges.",
            "Healthy": "STATUS: Optimal. Continue monitoring."
        };
        return advice[diagnosis] || "Consult agronomist.";
    };

    const isHealthy = result.diagnosis === 'Healthy';
    const statusColor = isHealthy ? '#00FF9D' : '#FF0055'; // Neon Green vs Neon Red

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <LinearGradient colors={['#0f0c29', '#302b63', '#24243e']} style={styles.background} />

            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>ANALYSIS COMPLETE</Text>
                    <View style={styles.headerLine} />
                </View>

                {/* Image Viewer */}
                <View style={styles.imageContainer}>
                    {displayImage ? (
                        <Image source={{ uri: displayImage }} style={styles.resultImage} />
                    ) : (
                        <View style={[styles.resultImage, styles.imagePlaceholder]}>
                            <Text style={styles.placeholderText}>IMAGE UNAVAILABLE</Text>
                        </View>
                    )}
                    <View style={styles.overlayFrame}>
                        <View style={[styles.corner, styles.tl]} />
                        <View style={[styles.corner, styles.tr]} />
                        <View style={[styles.corner, styles.bl]} />
                        <View style={[styles.corner, styles.br]} />
                    </View>
                </View>

                {/* Toggle Switch */}
                {result.segmented_image && (
                    <View style={styles.toggleContainer}>
                        <Text style={styles.toggleText}>ORIGINAL</Text>
                        <Switch
                            trackColor={{ false: "#767577", true: "#00E0FF" }}
                            thumbColor={showSegmented ? "#fff" : "#f4f3f4"}
                            onValueChange={setShowSegmented}
                            value={showSegmented}
                        />
                        <Text style={[styles.toggleText, { color: '#00E0FF' }]}>AI VISION</Text>
                    </View>
                )}

                {/* Diagnosis Card */}
                <View style={[styles.card, { borderColor: statusColor }]}>
                    <View style={styles.row}>
                        <Text style={styles.label}>DIAGNOSIS:</Text>
                        <Text style={[styles.value, { color: statusColor }]}>{result.diagnosis.toUpperCase()}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>CONFIDENCE:</Text>
                        <Text style={styles.value}>{result.confidence}%</Text>
                    </View>
                    <Text style={styles.description}>{result.description}</Text>
                </View>

                {/* Data Viz */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>SPECTRAL ANALYSIS</Text>
                    {Object.entries(result.analysis || {}).map(([color, pct]) => (
                        <View key={color} style={styles.statRow}>
                            <Text style={styles.statLabel}>{color.toUpperCase()}</Text>
                            <View style={styles.statBarContainer}>
                                <View style={[styles.statBar, { width: `${pct}%`, backgroundColor: getColorHex(color) }]} />
                            </View>
                            <Text style={styles.statValue}>{pct}%</Text>
                        </View>
                    ))}
                </View>

                {/* Recommendation */}
                <View style={[styles.card, styles.adviceCard]}>
                    <Text style={styles.sectionTitle}>PROTOCOL</Text>
                    <Text style={styles.adviceText}>{getAdvice(result.diagnosis)}</Text>
                </View>

                <TouchableOpacity
                    style={styles.newButton}
                    onPress={() => navigation.navigate('Home')}
                >
                    <Text style={styles.newButtonText}>NEW SCAN</Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
}

function getColorHex(name) {
    switch (name) {
        case 'Green': return '#00FF9D';
        case 'Yellow': return '#FFE600';
        case 'Purple': return '#D300C5';
        case 'Brown': return '#8B4513';
        default: return '#555';
    }
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    background: {
        position: 'absolute',
        left: 0, top: 0, right: 0, bottom: 0,
    },
    scrollContent: {
        padding: 20,
        paddingTop: 60,
    },
    header: {
        alignItems: 'center',
        marginBottom: 30,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '900',
        color: '#fff',
        letterSpacing: 2,
    },
    headerLine: {
        width: 50,
        height: 3,
        backgroundColor: '#00E0FF',
        marginTop: 10,
    },
    imageContainer: {
        marginBottom: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    resultImage: {
        width: width - 40,
        height: width - 40,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
    },
    imagePlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.45)',
    },
    placeholderText: {
        color: '#777',
        fontSize: 12,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    overlayFrame: {
        ...StyleSheet.absoluteFillObject,
        margin: 10, // Adjust to match image visual
        pointerEvents: 'none',
    },
    corner: {
        position: 'absolute',
        width: 20,
        height: 20,
        borderColor: '#00E0FF',
        borderWidth: 3,
    },
    tl: { top: -5, left: -5, borderRightWidth: 0, borderBottomWidth: 0 },
    tr: { top: -5, right: -5, borderLeftWidth: 0, borderBottomWidth: 0 },
    bl: { bottom: -5, left: -5, borderRightWidth: 0, borderTopWidth: 0 },
    br: { bottom: -5, right: -5, borderLeftWidth: 0, borderTopWidth: 0 },

    toggleContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 30,
        backgroundColor: 'rgba(0,0,0,0.5)',
        padding: 10,
        borderRadius: 30,
        alignSelf: 'center',
    },
    toggleText: {
        color: '#777',
        fontSize: 12,
        fontWeight: 'bold',
        marginHorizontal: 10,
        letterSpacing: 1,
    },

    card: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 0,
        borderLeftWidth: 4,
        borderColor: '#fff',
        padding: 20,
        marginBottom: 20,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    label: {
        color: '#888',
        fontSize: 12,
        fontWeight: 'bold',
    },
    value: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
    description: {
        fontSize: 14,
        color: '#ddd',
        marginTop: 10,
        fontStyle: 'italic',
    },
    sectionTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#00E0FF',
        marginBottom: 20,
        letterSpacing: 1,
    },
    statRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
    },
    statLabel: {
        width: 60,
        fontSize: 10,
        color: '#aaa',
        fontWeight: 'bold',
    },
    statBarContainer: {
        flex: 1,
        height: 6,
        backgroundColor: '#222',
        borderRadius: 3,
        marginHorizontal: 10,
    },
    statBar: {
        height: '100%',
        borderRadius: 3,
        shadowColor: '#fff',
        shadowOpacity: 0.5,
        shadowRadius: 5,
    },
    statValue: {
        width: 40,
        textAlign: 'right',
        fontSize: 12,
        color: '#fff',
        fontWeight: 'bold',
    },
    adviceText: {
        fontSize: 14,
        color: '#eee',
        lineHeight: 22,
        fontFamily: 'monospace',
    },
    newButton: {
        backgroundColor: '#00E0FF',
        padding: 20,
        alignItems: 'center',
        marginBottom: 30,
        shadowColor: '#00E0FF',
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 5,
    },
    newButtonText: {
        color: '#000',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 2,
    },
});
