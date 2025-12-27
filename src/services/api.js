import axios from 'axios';

// REPLACE WITH YOUR COMPUTER'S LAN IP IF USING EXPO GO ON PHYSICAL DEVICE
// For Android Emulator, use 'http://10.0.2.2:8000'
// For iOS Simulator, use 'http://localhost:8000'
const BASE_URL = 'http://127.0.0.1:8000';

export const api = axios.create({
    baseURL: BASE_URL,
    timeout: 10000,
});

export const diagnoseImage = async (imageUri) => {
    const formData = new FormData();
    formData.append('file', {
        uri: imageUri,
        name: 'leaf.jpg',
        type: 'image/jpeg',
    });

    try {
        const response = await api.post('/diagnose', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    } catch (error) {
        console.error("API Error:", error);
        throw error;
    }
};
