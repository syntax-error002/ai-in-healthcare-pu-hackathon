import axios from 'axios';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export const api = axios.create({
    baseURL: BASE_URL,
    timeout: 20000,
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
        console.error("API Error:", BASE_URL, error);
        throw error;
    }
};
