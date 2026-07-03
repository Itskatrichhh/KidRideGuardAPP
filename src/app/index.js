import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ImageBackground, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getExistingSession, roleHomeRoute } from '../services/authService';

export default function SplashScreen() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    (async () => {
      // "Stay signed in" lives here: if a valid session already exists,
      // skip straight to that role's home screen. Only show the
      // Get Started button if there's genuinely no session.
      const role = await getExistingSession();
      if (role) {
        router.replace(roleHomeRoute(role));
        return;
      }
      setCheckingSession(false);
    })();
  }, []);

  if (checkingSession) {
    return (
      <View style={styles.loadingContainer}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator size="large" color="#1565C0" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />

      <ImageBackground
        source={{ uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDOXIQsk33Ca8ozj-Jz8wj_nl9vcF0Kfj6kw1z5lV6Rdn3Dfbs4Ua0D-xV6yE9QnHXLYI75akOWgBp47_B_88NfOXIE92-sZgvpMOJEApDCM3ZT0zCgz3ly2zZcuVIt65NJ2nPrmWd5Z62S75DSNugytWLpc4c__a2oyYtFmgVYHfPgxX87-GJTz2RgDGm47aMm1J-CckAaGVX6RuK_ALBls2M_k3wtpMSm90_GC00wdrAD_D3spwMBw7fgNU-5s2Kx4Kda-HPswKD6' }}
        style={styles.backgroundImage}
      >
        <View style={styles.overlay} />

        <View style={styles.topSection}>
          <View style={styles.logoContainer}>
            <Image
              source={{ uri: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDP4SL_eS3AatS-lhjBrfIKlPQZh632rSKe8zOmBcaZqcB1jXDM6tAwIMs4oX7LrOq6qU5ZbvogaRKqhGlrGzxNpbqTjlSzCB-Zjhe4u9-1cSIZLShW0AZgFFVzQzPFLlXI_LJxpjPBQ7ya58RMYdUv8Z3IVX5wBqilJ00Frr-fuiczMmAtF6PtE2JpS97sOO2h4OaUzX-zZR6ARFD_Alqev3kb-Vz0lRl9RD1rlpMh5_LjquDy0i1H8AYz6Nn0scgOw3MkY57Gq-pY' }}
              style={styles.logo}
            />
          </View>
          <View style={styles.taglineContainer}>
            <Text style={styles.tagline}>Safe Rides. Happy Kids.</Text>
          </View>
        </View>

        <View style={styles.bottomCard}>
          <Text style={styles.trustedText}>TRUSTED BY SCHOOLS ACROSS INDIA</Text>
          <TouchableOpacity style={styles.button} onPress={() => router.push('/phone-entry')}>
            <Text style={styles.buttonText}>Get Started</Text>
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f4faff' },
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.3)' },
  topSection: { alignItems: 'center', marginTop: 100 },
  logoContainer: { width: 120, height: 120, backgroundColor: 'white', borderRadius: 60, padding: 10, elevation: 10 },
  logo: { width: '100%', height: '100%', resizeMode: 'contain', borderRadius: 60 },
  taglineContainer: { backgroundColor: 'rgb(255, 255, 255)', padding: 5, borderRadius: 20, marginTop: 5 },
  tagline: { fontSize: 16, color: '#0077ff', fontWeight: '800', textAlign: 'center' },
  bottomCard: { position: 'absolute', bottom: 0, width: '100%', backgroundColor: 'white', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 30, alignItems: 'center' },
  trustedText: { fontSize: 12, color: '#666', marginBottom: 20 },
  button: { backgroundColor: '#1565C0', width: '100%', padding: 18, borderRadius: 50, alignItems: 'center', marginBottom: 30 },
  buttonText: { color: 'white', fontSize: 18, fontWeight: '700' },
});
