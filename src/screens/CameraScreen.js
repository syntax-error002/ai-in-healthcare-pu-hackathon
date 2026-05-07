import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Easing, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { diagnoseImage } from '../services/api';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';

export default function CameraScreen({ navigation }) {
    const [permission, requestPermission] = useCameraPermissions();
    const [cameraRef, setCameraRef] = useState(null);
    const [scannerActive, setScannerActive] = useState(true);
    const [liveDiagnosis, setLiveDiagnosis] = useState(null);
    const [lastImageUri, setLastImageUri] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    // Animation Values
    const scannerAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current; // For diagnosis text result

    // Start/Stop scanner animation
    useEffect(() => {
        startScanAnim();
    }, []);

    // Use Focus Effect to start/stop loop when screen is focused/blurred
    useFocusEffect(
        useCallback(() => {
            setScannerActive(true);
            return () => setScannerActive(false); // Cleanup on leave
        }, [])
    );

    // The Heartbeat Loop
    useEffect(() => {
        let intervalId;
        if (scannerActive && cameraRef) {
            intervalId = setInterval(async () => {
                if (!isAnalyzing) {
                    await performSilentScan();
                }
            }, 1500); // Scan every 1.5 seconds
        }
        return () => clearInterval(intervalId);
    }, [scannerActive, cameraRef, isAnalyzing]);


    const startScanAnim = () => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(scannerAnim, { toValue: 1, duration: 1500, easing: Easing.linear, useNativeDriver: true }),
                Animated.timing(scannerAnim, { toValue: 0, duration: 1500, easing: Easing.linear, useNativeDriver: true })
            ])
        ).start();
    };

    const performSilentScan = async () => {
        if (!cameraRef) return;

        setIsAnalyzing(true);
        try {
            const photo = await cameraRef.takePictureAsync({
                quality: 0.4, // Low quality for speed
                skipProcessing: true, // Faster
            });
            setLastImageUri(photo.uri);

            const result = await diagnoseImage(photo.uri);

            setLiveDiagnosis(result);

            // Flash the result
            Animated.sequence([
                Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
                Animated.delay(800),
                Animated.timing(fadeAnim, { toValue: 0.5, duration: 500, useNativeDriver: true })
            ]).start();

        } catch (error) {
            // Silent fail in AR mode
            console.log("Scan skip:", error.message);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const lockAnalysis = () => {
        if (liveDiagnosis) {
            setScannerActive(false); // Stop loop
            // Pass the last live result to the detail screen
            // We need to re-capture high quality or just use the last one? 
            // Let's use the current one for fluidity.
            // Ideally we capture a new high-res one, but for speed let's just pass data:
            // NOTE: We don't have the image saved per se unless we state it. 
            // User wants "View Details".

            // Workaround: We navigate with the last result. 
            // The imageUri might be temp, but it works.
            // Since we loop fast, imageUri changes. We pass the 'result'.

            // Actually, let's just pause and show a modal?
            // No, existing ResultScreen is good.
            // Problem: We need a valid imageUri. The loop overwrites 'photo'.
            // We'll just navigation.navigate with the data we have.
            Alert.alert("Analysis Locked", "View detailed report?", [
                { text: "Cancel", onPress: () => setScannerActive(true) },
                { text: "View Report", onPress: () => navigation.navigate('Result', { result: liveDiagnosis, imageUri: lastImageUri }) }
                // Note: ResultScreen needs imageUri. Ideally we pass the base64 segmented one as fallback.
            ]);
        }
    };

    // Helper to color code the HUD
    const getHudColor = () => {
        if (!liveDiagnosis) return '#00E0FF'; // Standby Cyan
        if (liveDiagnosis.diagnosis === 'Healthy') return '#00FF9D'; // Green
        return '#FF0055'; // Warning Red
    };

    if (!permission || !permission.granted) {
        return <View style={styles.container}><TouchableOpacity onPress={requestPermission}><Text style={{ color: '#fff', marginTop: 50 }}>Grant Camera</Text></TouchableOpacity></View>;
    }

    const hudColor = getHudColor();

    return (
        <View style={styles.container}>
            <StatusBar style="light" hidden />

            <CameraView
                style={styles.camera}
                facing="back"
                ref={(ref) => setCameraRef(ref)}
            >
                <View style={styles.overlay}>

                    {/* HUD Header */}
                    <View style={styles.header}>
                        <View style={[styles.statusBadge, { borderColor: hudColor }]}>
                            <Text style={[styles.statusText, { color: hudColor }]}>
                                {liveDiagnosis ? liveDiagnosis.diagnosis.toUpperCase() : "SCANNING..."}
                            </Text>
                        </View>
                        {liveDiagnosis && (
                            <Text style={styles.confidenceText}>
                                CONFIDENCE: {liveDiagnosis.confidence}%
                            </Text>
                        )}
                    </View>

                    {/* Main Reticle */}
                    <View style={[styles.reticle, { borderColor: hudColor }]}>
                        {/* Laser Animation */}
                        <Animated.View style={[
                            styles.laser,
                            {
                                backgroundColor: hudColor,
                                transform: [{
                                    translateY: scannerAnim.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0, 280] // Matches reticle height
                                    })
                                }]
                            }
                        ]} />

                        {/* Analysis Data Grid (Visual Fluff) */}
                        {isAnalyzing && (
                            <Text style={styles.processingIndicator}>PROCESSING FRAME...</Text>
                        )}
                    </View>

                    {/* Footer / Results */}
                    <View style={styles.footer}>
                        {liveDiagnosis && liveDiagnosis.diagnosis !== 'Healthy' && (
                            <Animated.View style={[styles.resultBox, { opacity: fadeAnim, borderColor: hudColor }]}>
                                <Text style={[styles.resultTitle, { color: hudColor }]}>DEFICIENCY DETECTED</Text>
                                <Text style={styles.resultDesc}>{liveDiagnosis.description}</Text>
                                <TouchableOpacity style={[styles.detailBtn, { backgroundColor: hudColor }]} onPress={() => navigation.navigate('Result', { result: liveDiagnosis, imageUri: lastImageUri })}>
                                    <Text style={styles.detailBtnText}>VIEW REPORT</Text>
                                </TouchableOpacity>
                            </Animated.View>
                        )}

                        {liveDiagnosis && liveDiagnosis.diagnosis === 'Healthy' && (
                            <Animated.View style={[styles.resultBox, { opacity: fadeAnim, borderColor: hudColor }]}>
                                <Text style={[styles.resultTitle, { color: hudColor }]}>SYSTEM NOMINAL</Text>
                                <Text style={styles.resultDesc}>Crop appears healthy. No action required.</Text>
                            </Animated.View>
                        )}

                        {!liveDiagnosis && (
                            <Text style={styles.hintText}>HOLD STEADY TO ANALYZE</Text>
                        )}
                    </View>

                </View>
            </CameraView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    camera: {
        flex: 1,
    },
    overlay: {
        flex: 1,
        justifyContent: 'space-between',
        padding: 20,
        backgroundColor: 'rgba(0,0,0,0.1)', // Slight dim
    },
    header: {
        marginTop: 40,
        alignItems: 'center',
    },
    statusBadge: {
        borderWidth: 2,
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 5,
        backgroundColor: 'rgba(0,0,0,0.7)',
        marginBottom: 5,
    },
    statusText: {
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 2,
    },
    confidenceText: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
        fontFamily: 'monospace',
    },
    reticle: {
        height: 300,
        borderWidth: 2,
        borderRadius: 20,
        marginHorizontal: 10,
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    laser: {
        height: 4,
        width: '100%',
        opacity: 0.8,
        position: 'absolute',
        top: 0,
        shadowColor: '#fff',
        shadowOpacity: 1,
        shadowRadius: 10,
    },
    processingIndicator: {
        color: '#fff',
        fontSize: 10,
        letterSpacing: 3,
        position: 'absolute',
        bottom: 10,
    },
    footer: {
        marginBottom: 30,
        minHeight: 150,
        justifyContent: 'flex-end',
    },
    resultBox: {
        backgroundColor: 'rgba(0,0,0,0.8)',
        padding: 20,
        borderRadius: 10,
        borderLeftWidth: 5,
    },
    resultTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 5,
        letterSpacing: 1,
    },
    resultDesc: {
        color: '#fff',
        marginBottom: 15,
    },
    detailBtn: {
        padding: 10,
        alignItems: 'center',
        borderRadius: 5,
    },
    detailBtnText: {
        color: '#000',
        fontWeight: '900',
        textTransform: 'uppercase',
    },
    hintText: {
        color: 'rgba(255,255,255,0.5)',
        textAlign: 'center',
        fontSize: 12,
        letterSpacing: 2,
    }
});
