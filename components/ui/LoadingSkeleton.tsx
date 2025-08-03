import React, { useEffect } from 'react';
import { View, StyleSheet, useColorScheme } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

interface LoadingSkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}

export const LoadingSkeleton = ({ 
  width = '100%', 
  height = 20, 
  borderRadius = 8,
  style 
}: LoadingSkeletonProps) => {
  const systemColorScheme = useColorScheme();
  const isDark = systemColorScheme === 'dark';
  
  const shimmerX = useSharedValue(-1);

  useEffect(() => {
    shimmerX.value = withRepeat(
      withTiming(1, { duration: 1500 }),
      -1,
      false
    );
  }, []);

  const shimmerStyle = useAnimatedStyle(() => {
    const translateX = interpolate(
      shimmerX.value,
      [-1, 1],
      [-100, 100]
    );

    return {
      transform: [{ translateX }],
    };
  });

  const baseColors = isDark 
    ? ['#1E293B', '#334155', '#1E293B'] as const
    : ['#F1F5F9', '#E2E8F0', '#F1F5F9'] as const;

  const shimmerColors = isDark
    ? ['transparent', 'rgba(148, 163, 184, 0.3)', 'transparent'] as const
    : ['transparent', 'rgba(255, 255, 255, 0.8)', 'transparent'] as const;

  return (
    <View style={[
      { width, height, borderRadius, overflow: 'hidden' },
      style
    ]}>
      <LinearGradient
        colors={baseColors}
        style={StyleSheet.absoluteFill}
      />
      <AnimatedLinearGradient
        colors={shimmerColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[StyleSheet.absoluteFill, shimmerStyle]}
      />
    </View>
  );
};

export const PostCardSkeleton = () => {
  const systemColorScheme = useColorScheme();
  const isDark = systemColorScheme === 'dark';
  
  const fadeOpacity = useSharedValue(0);

  useEffect(() => {
    fadeOpacity.value = withTiming(1, { duration: 300 });
  }, []);

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fadeOpacity.value,
  }));

  return (
    <Animated.View style={[
      styles.skeletonCard,
      {
        backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
        shadowColor: isDark ? '#000000' : '#000000',
      },
      fadeStyle,
    ]}>
      <View style={styles.skeletonContent}>
        <LoadingSkeleton width={120} height={120} borderRadius={12} />
        <View style={styles.skeletonText}>
          <View style={styles.skeletonMeta}>
            <LoadingSkeleton width={60} height={12} borderRadius={6} />
            <LoadingSkeleton width={80} height={12} borderRadius={6} />
          </View>
          <LoadingSkeleton width="100%" height={16} borderRadius={8} style={{ marginBottom: 8 }} />
          <LoadingSkeleton width="80%" height={16} borderRadius={8} style={{ marginBottom: 8 }} />
          <LoadingSkeleton width="60%" height={12} borderRadius={6} style={{ marginBottom: 12 }} />
          <LoadingSkeleton width="40%" height={12} borderRadius={6} />
        </View>
      </View>
    </Animated.View>
  );
};

export const CategoryChipSkeleton = () => {
  const systemColorScheme = useColorScheme();
  const isDark = systemColorScheme === 'dark';

  return (
    <View style={[
      styles.skeletonChip,
      { backgroundColor: isDark ? '#374151' : '#F3F4F6' }
    ]}>
      <LoadingSkeleton width={80} height={14} borderRadius={7} />
    </View>
  );
};

const styles = StyleSheet.create({
  skeletonCard: {
    marginHorizontal: 24,
    marginBottom: 20,
    borderRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  skeletonContent: {
    flexDirection: 'row',
    padding: 0,
  },
  skeletonText: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
  },
  skeletonMeta: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  skeletonChip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    marginRight: 12,
  },
});