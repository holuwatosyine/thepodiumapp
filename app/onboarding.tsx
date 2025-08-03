import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  useColorScheme,
  ScrollView,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import Animated,
{
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, Newspaper, Users, HeartHandshake, Star, CircleCheck as CheckCircle } from 'lucide-react-native';
import { useNewsStore } from '../store/newsStore';

const { width, height } = Dimensions.get('window');

const onboardingData = [
  {
    id: 1,
    title: 'Welcome to ThePodiumMedia',
    subtitle: 'Celebrating Inspiring Success Stories of Africans Worldwide',
    icon: Newspaper,
    gradient: ['#16A34A', '#22C55E'], // Primary green gradient
    primaryColor: '#16A34A', // Green for brand consistency
    description: 'The Podium International Magazine is the hybrid global media platform for celebrating the impactful journeys and achievements of Africans all over the world.',
  },
  {
    id: 2,
    title: 'Our Purpose & Vision',
    subtitle: 'Positively Projecting Africa and Africans',
    icon: Star,
    gradient: ['#16A34A', '#22C55E'], // Green gradient
    primaryColor: '#16A34A',
    description: 'We provide a credible platform for sharing success stories, serving as a change agent for African youths, and promoting a new value system rooted in excellence and integrity. Our vision is to be globally acclaimed for identifying and showcasing African success.',
  },
  {
    id: 3,
    title: 'Mission & Core Values',
    subtitle: 'Inspiring, Motivating, and Creating Value',
    icon: HeartHandshake,
    gradient: ['#16A34A', '#22C55E'], // Green gradient
    primaryColor: '#16A34A',
    description: 'Our mission: Share credible stories so others can learn and be inspired. We work with organizations to reward hard work and integrity. Our core values: Excellence, Professionalism, Integrity, Diversity, Inclusion, Respect.',
  },
  {
    id: 4,
    title: 'Personalize Your Podium Experience',
    subtitle: 'Select your interests to get tailored stories and reports',
    icon: CheckCircle,
    gradient: ['#16A34A', '#22C55E'], // Green gradient
    primaryColor: '#16A34A',
    description: 'Choose what matters most to you: Executive Profiles, Interviews, Special Reports, Events, News, and Opinion Articles.',
  },
];

const interestCategories = [
  { id: 'executive', name: 'Executive Profiles', emoji: '🧑‍💼', color: '#16A34A' }, // Green
  { id: 'interviews', name: 'Interviews', emoji: '🎤', color: '#16A34A' }, // Green
  { id: 'special', name: 'Special Report', emoji: '📊', color: '#16A34A' }, // Green
  { id: 'events', name: 'Events', emoji: '🎉', color: '#16A34A' }, // Green
  { id: 'news', name: 'News', emoji: '📰', color: '#16A34A' }, // Green
  { id: 'opinion', name: 'Opinion Articles', emoji: '💬', color: '#16A34A' }, // Green
];

export default function OnboardingScreen() {
  const systemColorScheme = useColorScheme();
  const isDark = systemColorScheme === 'dark';
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const opacity = useSharedValue(1);
  const { setOnboardingCompleted, updateUserPreferences } = useNewsStore();

  // Removed translateX animation which was causing text disappearing issues

  const nextSlide = () => {
    if (currentIndex < onboardingData.length - 1) {
      const nextIndex = currentIndex + 1;
      // Simplified animation - just fade transition
      opacity.value = withTiming(0, { duration: 150 }, () => {
        runOnJS(setCurrentIndex)(nextIndex);
        opacity.value = withTiming(1, { duration: 150 });
      });
    } else {
      completeOnboarding();
    }
  };

  const completeOnboarding = () => {
    // Save selected interests
    updateUserPreferences({ interests: selectedInterests });
    setOnboardingCompleted(true);
    router.replace('/(tabs)');
  };

  const skip = () => {
    setOnboardingCompleted(true);
    router.replace('/(tabs)');
  };

  const toggleInterest = (interestId: string) => {
    setSelectedInterests(prev => 
      prev.includes(interestId)
        ? prev.filter(id => id !== interestId)
        : [...prev, interestId]
    );
  };

  // Simplified animation style - just opacity fade
  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
    };
  });

  const dotAnimatedStyle = (index: number) =>
    useAnimatedStyle(() => {
      const inputRange = [index - 1, index, index + 1];
      const scale = interpolate(
        currentIndex,
        inputRange,
        [0.8, 1.2, 0.8],
        'clamp'
      );
      const dotOpacity = interpolate(
        currentIndex,
        inputRange,
        [0.3, 1, 0.3],
        'clamp'
      );
      return {
        transform: [{ scale }],
        opacity: dotOpacity,
      };
    });

  const renderInterestItem = ({ item }: { item: typeof interestCategories[0] }) => {
    const isSelected = selectedInterests.includes(item.id);
    
    return (
      <TouchableOpacity
        style={[
          styles.interestItem,
          {
            backgroundColor: isSelected 
              ? item.color 
              : isDark ? '#374151' : '#F3F4F6',
            borderColor: isSelected ? item.color : 'transparent',
          }
        ]}
        onPress={() => toggleInterest(item.id)}
        activeOpacity={0.7}
      >
        <Text style={styles.interestEmoji}>{item.emoji}</Text>
        <Text style={[
          styles.interestText,
          {
            color: isSelected 
              ? '#FFFFFF' 
              : isDark ? '#FFFFFF' : '#374151'
          }
        ]}>
          {item.name}
        </Text>
        {isSelected && (
          <CheckCircle size={16} color="#FFFFFF" style={styles.checkIcon} />
        )}
      </TouchableOpacity>
    );
  };

  const currentSlide = onboardingData[currentIndex];
  const isInterestSlide = currentIndex === onboardingData.length - 1;

  // Debug logging
  console.log('Current slide:', currentIndex, currentSlide?.title);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: isDark ? '#111827' : '#FFFFFF' }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      
      {/* Skip Button */}
      <TouchableOpacity style={styles.skipButton} onPress={skip}>
        <Text style={[styles.skipText, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
          Skip
        </Text>
      </TouchableOpacity>

      <Animated.View style={[styles.content, animatedStyle]}>
        {!isInterestSlide ? (
          <>
            {/* Icon and Gradient Background */}
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={currentSlide.gradient}
                style={styles.iconGradient}
              >
                <currentSlide.icon size={64} color="#FFFFFF" />
              </LinearGradient>
            </View>

            {/* Title with Brand Colors - "The" in red, rest in green */}
            <View style={styles.textContainer}>
              <View style={styles.titleContainer}>
                {currentIndex === 0 ? (
                  <View style={styles.titleRow}>
                    <Text style={[styles.title, { color: '#DC2626' }]}>The</Text>
                    <Text style={[styles.title, { color: '#16A34A' }]}>PodiumMedia</Text>
                  </View>
                ) : (
                  <Text style={[styles.title, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                    {currentSlide.title}
                  </Text>
                )}
              </View>
              <Text style={[styles.subtitle, { color: isDark ? '#D1D5DB' : '#6B7280' }]}>
                {currentSlide.subtitle}
              </Text>
              <Text style={[styles.description, { color: isDark ? '#9CA3AF' : '#8B8B8B' }]}>
                {currentSlide.description}
              </Text>
            </View>
          </>
        ) : (
          <>
            {/* Interest Selection */}
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={currentSlide.gradient}
                style={styles.iconGradient}
              >
                <currentSlide.icon size={64} color="#FFFFFF" />
              </LinearGradient>
            </View>

            <View style={styles.interestContainer}>
              <Text style={[styles.title, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                {currentSlide.title}
              </Text>
              <Text style={[styles.subtitle, { color: isDark ? '#D1D5DB' : '#6B7280', marginBottom: 24 }]}>
                {currentSlide.subtitle}
              </Text>
              <Text style={[styles.description, { color: isDark ? '#9CA3AF' : '#8B8B8B', marginBottom: 32 }]}>
                {currentSlide.description}
              </Text>

              <FlatList
                data={interestCategories}
                renderItem={renderInterestItem}
                keyExtractor={(item) => item.id}
                numColumns={2}
                contentContainerStyle={styles.interestGrid}
                showsVerticalScrollIndicator={false}
                scrollEnabled={false} // Prevent scrolling conflicts
              />

              <Text style={[styles.selectionCount, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
                {selectedInterests.length} interest{selectedInterests.length !== 1 ? 's' : ''} selected
              </Text>
            </View>
          </>
        )}

        {/* Page Indicators */}
        <View style={styles.pagination}>
          {onboardingData.map((_, index) => (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor: index === currentIndex 
                    ? currentSlide.gradient[0] 
                    : isDark ? '#374151' : '#E5E7EB',
                },
                dotAnimatedStyle(index),
              ]}
            />
          ))}
        </View>
      </Animated.View>

      {/* Bottom Actions */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity 
          style={[
            styles.nextButton,
            isInterestSlide && selectedInterests.length === 0 && styles.disabledButton
          ]} 
          onPress={nextSlide}
          disabled={isInterestSlide && selectedInterests.length === 0}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={
              isInterestSlide && selectedInterests.length === 0
                ? ['#9CA3AF', '#6B7280']
                : currentSlide.gradient
            }
            style={styles.nextButtonGradient}
          >
            <Text style={styles.nextButtonText}>
              {isInterestSlide 
                ? 'Start Reading News' 
                : currentIndex === onboardingData.length - 2 
                  ? 'Personalize Experience' 
                  : 'Continue'
              }
            </Text>
            <ChevronRight size={20} color="#FFFFFF" />
          </LinearGradient>
        </TouchableOpacity>
        
        <Text style={[styles.appName, { color: isDark ? '#9CA3AF' : '#6B7280' }]}>
          ThePodiumMedia • Stay Connected
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  skipButton: {
    position: 'absolute',
    top: 60,
    right: 20,
    zIndex: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconContainer: {
    marginBottom: 60,
  },
  iconGradient: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 60,
    width: '100%', // Ensure full width for proper centering
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 40,
    marginRight: 8, // Space between "The" and "PodiumMedia"
  },
  subtitle: {
    fontSize: 18,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 26,
    maxWidth: 300,
    marginBottom: 12,
    width: '100%', // Ensure text takes full width
  },
  description: {
    fontSize: 15,
    color: '#8B8B8B',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
    fontWeight: '400',
    width: '100%', // Ensure text takes full width
  },
  interestContainer: {
    flex: 1,
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
  },
  interestGrid: {
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  interestItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    margin: 6,
    minWidth: 140,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  interestEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  interestText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  checkIcon: {
    marginLeft: 4,
  },
  selectionCount: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 20,
    marginBottom: 20,
    textAlign: 'center',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 6,
  },
  bottomContainer: {
    paddingHorizontal: 40,
    paddingBottom: 40,
    alignItems: 'center',
  },
  nextButton: {
    width: '100%',
    marginBottom: 20,
  },
  disabledButton: {
    opacity: 0.6,
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  nextButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginRight: 8,
  },
  appName: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },
});