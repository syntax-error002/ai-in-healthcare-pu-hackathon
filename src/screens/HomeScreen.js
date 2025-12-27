import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

export default function HomeScreen({ navigation }) {
    // Simple pulse animation
    const scaleValue = React.useRef(new Animated.Value(1)).current;

    React.useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(scaleValue, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
                Animated.timing(scaleValue, { toValue: 1, duration: 1000, useNativeDriver: true }),
            ])
        ).start();
    }, []);

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <LinearGradient
                colors={['#000000', '#0a0a0a', '#111']}
                style={styles.background}
            />

            {/* Decorative Grid */}
            <View style={styles.gridOverlay} />

            <View style={styles.content}>
                <View style={styles.scannerAnimation}>
                    <View style={styles.scannerLine} />
                    <Text style={styles.logoIcon}>✤</Text>
                </View>

                <Text style={styles.title}>CROP<Text style={styles.titleHighlight}>DOCTOR</Text></Text>
                <Text style={styles.subtitle}>AI-POWERED DIAGNOSTICS SYSTEM</Text>

                <View style={styles.statsContainer}>
                    <View style={styles.statBox}>
                        <Text style={styles.statNumber}>100%</Text>
                        <Text style={styles.statLabel}>AI UPTIME</Text>
                    </View>
                    <View style={styles.statSeparator} />
                    <View style={styles.statBox}>
                        <Text style={styles.statNumber}>v0.92</Text>
                        <Text style={styles.statLabel}>BETA</Text>
                    </View>
                </View>

                <Animated.View style={{ transform: [{ scale: scaleValue }], width: '100%' }}>
                    <TouchableOpacity
                        style={styles.button}
                        onPress={() => navigation.navigate('Camera')}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.buttonText}>INITIALIZE SCAN</Text>
                    </TouchableOpacity>
                </Animated.View>

                <Text style={styles.footer}>SECURE CONNECTION • ENCRYPTED</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#000',
    },
    background: {
        ...StyleSheet.absoluteFillObject,
    },
    gridOverlay: {
        ...StyleSheet.absoluteFillObject,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
        // Can't do complex grid in plain view without tiling, keeping simple
    },
    content: {
        alignItems: 'center',
        padding: 30,
        width: '100%',
        zIndex: 2,
    },
    scannerAnimation: {
        width: 100,
        height: 100,
        borderRadius: 50,
        borderWidth: 1,
        borderColor: '#00E0FF',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 40,
        backgroundColor: 'rgba(0, 224, 255, 0.1)',
    },
    logoIcon: {
        fontSize: 40,
        color: '#00E0FF',
    },
    title: {
        fontSize: 42,
        fontWeight: '900',
        color: '#fff',
        marginBottom: 5,
        letterSpacing: 3,
    },
    titleHighlight: {
        color: '#00E0FF',
    },
    subtitle: {
        fontSize: 12,
        color: '#666',
        textAlign: 'center',
        marginBottom: 60,
        letterSpacing: 4,
    },
    statsContainer: {
        flexDirection: 'row',
        marginBottom: 60,
    },
    statBox: {
        alignItems: 'center',
    },
    statNumber: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    statLabel: {
        color: '#444',
        fontSize: 10,
        marginTop: 2,
    },
    statSeparator: {
        width: 1,
        height: '100%',
        backgroundColor: '#333',
        marginHorizontal: 30,
    },
    button: {
        backgroundColor: 'transparent',
        paddingVertical: 20,
        paddingHorizontal: 40,
        borderRadius: 2,
        borderWidth: 1,
        borderColor: '#00E0FF',
        width: '100%',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 224, 255, 0.1)',
    },
    buttonText: {
        color: '#00E0FF',
        fontSize: 16,
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 3,
    },
    footer: {
        position: 'absolute',
        bottom: -100, // Push down
        color: '#333',
        fontSize: 10,
        letterSpacing: 2,
    }
});
