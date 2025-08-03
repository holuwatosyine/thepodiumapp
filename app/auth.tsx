import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useColorScheme,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  Shield,
} from 'lucide-react-native';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../services/firebase';
import { useNewsStore } from '../store/newsStore';

export default function AuthScreen() {
  const systemColorScheme = useColorScheme();
  const { darkMode, setUser } = useNewsStore();
  const isDark = darkMode !== undefined ? darkMode : systemColorScheme === 'dark';

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const slideAnim = useSharedValue(0);
  const fadeAnim = useSharedValue(1);

  React.useEffect(() => {
    slideAnim.value = withSpring(1, { damping: 20, stiffness: 300 });
  }, []);

  const toggleMode = () => {
    fadeAnim.value = withTiming(0, { duration: 200 }, () => {
      setIsLogin(!isLogin);
      slideAnim.value = 0;
      slideAnim.value = withSpring(1, { damping: 20, stiffness: 300 });
      fadeAnim.value = withTiming(1, { duration: 300 });
    });
  };

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!isLogin) {
      if (password !== confirmPassword) {
        Alert.alert('Error', 'Passwords do not match');
        return;
      }
      if (!displayName) {
        Alert.alert('Error', 'Please enter your display name');
        return;
      }
    }

    setLoading(true);

    try {
      let userCredential;

      if (isLogin) {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } else {
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, {
          displayName: displayName,
        });
      }

      const user = userCredential.user;
      const userData = {
        uid: user.uid,
        email: user.email ?? '',
        displayName: user.displayName || displayName,
        photoURL: user.photoURL ?? '',
        preferences: {
          interests: [],
          preferredLanguage: 'en-NG',
          notificationsEnabled: true,
          autoPlayTTS: false,
          darkModePreference: 'auto' as const,
          readingSpeed: 1.0,
          fontSize: 'medium' as const,
        },
        createdAt: new Date().toISOString(),
      };

      setUser(userData);
      router.replace('/(tabs)/profile'); // Navigate to profile tab after login
    } catch (error: any) {
      console.error('Auth error:', error);
      Alert.alert('Error', error.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const animatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(slideAnim.value, [0, 1], [100, 0]);
    return {
      transform: [{ translateX }],
      opacity: fadeAnim.value,
    };
  });

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#0F172A' : '#F8FAFC' }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      
      {/* Background Gradient */}
      <LinearGradient
        colors={isDark 
          ? ['#0F172A', '#1E293B', '#334155']
          : ['#F8FAFC', '#E2E8F0', '#CBD5E1']
        }
        style={styles.backgroundGradient}
      >
        {/* Floating Elements */}
        <View style={[styles.floatingElement, styles.element1]} />
        <View style={[styles.floatingElement, styles.element2]} />
        <View style={[styles.floatingElement, styles.element3]} />
      </LinearGradient>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoid}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <LinearGradient
                colors={['#3B82F6', '#8B5CF6', '#EC4899']}
                style={styles.logoGradient}
              >
                <Sparkles size={32} color="#FFFFFF" />
              </LinearGradient>
            </View>
            <Text style={[styles.title, { color: isDark ? '#FFFFFF' : '#1E293B' }]}>
              Welcome to ThePodiumMedia
            </Text>
            <Text style={[styles.subtitle, { color: isDark ? '#94A3B8' : '#64748B' }]}>
              {isLogin ? 'Sign in to continue' : 'Create your account'}
            </Text>
          </View>

          {/* Form */}
          <Animated.View style={[styles.formContainer, animatedStyle]}>
            <BlurView intensity={80} style={styles.formBlur}>
              <LinearGradient
                colors={isDark 
                  ? ['rgba(30, 41, 59, 0.8)', 'rgba(15, 23, 42, 0.8)']
                  : ['rgba(255, 255, 255, 0.9)', 'rgba(248, 250, 252, 0.9)']
                }
                style={styles.formGradient}
              >
                {/* Display Name Field (Register only) */}
                {!isLogin && (
                  <View style={styles.inputContainer}>
                    <View style={[styles.inputWrapper, { borderColor: isDark ? '#374151' : '#E5E7EB' }]}>
                      <User size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                      <TextInput
                        style={[styles.input, { color: isDark ? '#FFFFFF' : '#111827' }]}
                        placeholder="Display Name"
                        placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                        value={displayName}
                        onChangeText={setDisplayName}
                        autoCapitalize="words"
                      />
                    </View>
                  </View>
                )}

                {/* Email Field */}
                <View style={styles.inputContainer}>
                  <View style={[styles.inputWrapper, { borderColor: isDark ? '#374151' : '#E5E7EB' }]}>
                    <Mail size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                    <TextInput
                      style={[styles.input, { color: isDark ? '#FFFFFF' : '#111827' }]}
                      placeholder="Email Address"
                      placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                    />
                  </View>
                </View>

                {/* Password Field */}
                <View style={styles.inputContainer}>
                  <View style={[styles.inputWrapper, { borderColor: isDark ? '#374151' : '#E5E7EB' }]}>
                    <Lock size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                    <TextInput
                      style={[styles.input, { color: isDark ? '#FFFFFF' : '#111827' }]}
                      placeholder="Password"
                      placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      autoComplete="password"
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                      {showPassword ? (
                        <EyeOff size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                      ) : (
                        <Eye size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Confirm Password Field (Register only) */}
                {!isLogin && (
                  <View style={styles.inputContainer}>
                    <View style={[styles.inputWrapper, { borderColor: isDark ? '#374151' : '#E5E7EB' }]}>
                      <Shield size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                      <TextInput
                        style={[styles.input, { color: isDark ? '#FFFFFF' : '#111827' }]}
                        placeholder="Confirm Password"
                        placeholderTextColor={isDark ? '#9CA3AF' : '#6B7280'}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        secureTextEntry={!showConfirmPassword}
                      />
                      <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                        {showConfirmPassword ? (
                          <EyeOff size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                        ) : (
                          <Eye size={20} color={isDark ? '#9CA3AF' : '#6B7280'} />
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Submit Button */}
                <TouchableOpacity
                  style={[styles.submitButton, { opacity: loading ? 0.7 : 1 }]}
                  onPress={handleAuth}
                  disabled={loading}
                  accessibilityLabel={isLogin ? "Sign In" : "Create Account"}
                >
                  <LinearGradient
                    colors={['#3B82F6', '#8B5CF6']}
                    style={styles.submitGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <Text style={styles.submitText}>
                      {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
                    </Text>
                    {!loading && <ArrowRight size={20} color="#FFFFFF" />}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Toggle Mode */}
                <View style={styles.toggleContainer}>
                  <Text style={[styles.toggleText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                    {isLogin ? "Don't have an account?" : 'Already have an account?'}
                  </Text>
                  <TouchableOpacity onPress={toggleMode} accessibilityLabel="Toggle sign in or sign up">
                    <Text style={[styles.toggleButton, { color: '#3B82F6' }]}>
                      {isLogin ? 'Sign Up' : 'Sign In'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Skip Button */}
                <TouchableOpacity
                  style={styles.skipButton}
                  onPress={() => router.replace('/(tabs)')}
                  accessibilityLabel="Continue without account"
                >
                  <Text style={[styles.skipText, { color: isDark ? '#64748B' : '#94A3B8' }]}>
                    Continue without account
                  </Text>
                </TouchableOpacity>
              </LinearGradient>
            </BlurView>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  floatingElement: {
    position: 'absolute',
    borderRadius: 100,
    opacity: 0.1,
  },
  element1: {
    width: 200,
    height: 200,
    backgroundColor: '#3B82F6',
    top: 100,
    right: -50,
  },
  element2: {
    width: 150,
    height: 150,
    backgroundColor: '#8B5CF6',
    bottom: 200,
    left: -30,
  },
  element3: {
    width: 100,
    height: 100,
    backgroundColor: '#EC4899',
    top: 300,
    left: 50,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    marginBottom: 20,
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  formContainer: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  formBlur: {
    borderRadius: 24,
  },
  formGradient: {
    padding: 24,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  submitButton: {
    marginTop: 8,
    marginBottom: 20,
    borderRadius: 12,
    overflow: 'hidden',
  },
  submitGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  submitText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    marginBottom: 16,
  },
  toggleText: {
    fontSize: 14,
  },
  toggleButton: {
    fontSize: 14,
    fontWeight: '600',
  },
  skipButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 14,
    textDecorationLine: 'underline',
  },
});