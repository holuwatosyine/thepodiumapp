import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useColorScheme, Alert } from 'react-native';
import { Play, Pause, Square, Volume2 } from 'lucide-react-native';
import * as Speech from 'expo-speech';

const LANGUAGES = [
  { label: 'English (Nigeria)', value: 'en-NG' },
  { label: 'Yoruba', value: 'yo-NG' },
  { label: 'Igbo', value: 'ig-NG' },
  { label: 'Pidgin English', value: 'en-NG-pidgin' },
  { label: 'Hausa', value: 'ha-NG' },
];

interface TTSControlsProps {
  visible: boolean;
  onClose: () => void;
  content: string;
  title: string;
  isDark?: boolean;
}

export default function TTSControls({ visible, onClose, content, title, isDark = false }: TTSControlsProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedLang, setSelectedLang] = useState(LANGUAGES[0].value);
  const [availableVoices, setAvailableVoices] = useState<Speech.Voice[]>([]);
  const [supportedLanguages, setSupportedLanguages] = useState<string[]>([]);
  const systemColorScheme = useColorScheme();
  const darkMode = isDark || systemColorScheme === 'dark';

  useEffect(() => {
    // Get available voices when component mounts
    const getAvailableVoices = async () => {
      try {
        const voices = await Speech.getAvailableVoicesAsync();
        setAvailableVoices(voices);
        
        // Extract supported language codes
        const languages = voices.map(voice => voice.language);
        const uniqueLanguages = [...new Set(languages)];
        setSupportedLanguages(uniqueLanguages);
        
        console.log('Available voices:', voices.length);
        console.log('Supported languages:', uniqueLanguages);
      } catch (error) {
        console.error('Error getting voices:', error);
      }
    };

    if (visible) {
      getAvailableVoices();
    }
  }, [visible]);

  useEffect(() => {
    // Clean up speech when component unmounts or becomes invisible
    if (!visible) {
      Speech.stop();
      setIsPlaying(false);
      setIsPaused(false);
    }
    
    return () => {
      Speech.stop();
    };
  }, [visible]);

  const findBestVoice = (languageCode: string): Speech.Voice | null => {
    // First try exact match
    let voice = availableVoices.find(v => v.language === languageCode);
    
    if (!voice) {
      // Try to find by language prefix (e.g., 'en' for 'en-NG')
      const langPrefix = languageCode.split('-')[0];
      voice = availableVoices.find(v => v.language.startsWith(langPrefix));
    }
    
    return voice || null;
  };

  const isLanguageSupported = (languageCode: string): boolean => {
    const voice = findBestVoice(languageCode);
    return voice !== null;
  };

  const handlePlay = async () => {
    if (!content || content.length === 0) return;

    try {
      if (isPaused) {
        setIsPaused(false);
      }
      
      Speech.stop(); // Stop any current speech
      
      // Check if the selected language is supported
      const voice = findBestVoice(selectedLang);
      
      if (!voice) {
        Alert.alert(
          'Language Not Supported',
          `The selected language (${selectedLang}) is not available on this device. Using default language instead.`,
          [{ text: 'OK' }]
        );
      }

      const speechOptions: Speech.SpeechOptions = {
        language: voice ? voice.language : selectedLang,
        rate: 0.8,
        pitch: 1.0,
        onStart: () => {
          setIsPlaying(true);
          setIsPaused(false);
        },
        onDone: () => {
          setIsPlaying(false);
          setIsPaused(false);
        },
        onStopped: () => {
          setIsPlaying(false);
          setIsPaused(false);
        },
        onError: (error) => {
          console.error('Speech error:', error);
          setIsPlaying(false);
          setIsPaused(false);
          Alert.alert(
            'Speech Error',
            'There was an error playing the speech. Please try again.',
            [{ text: 'OK' }]
          );
        },
      };

      // If we found a specific voice, use it
      if (voice) {
        speechOptions.voice = voice.identifier;
      }
      
      await Speech.speak(content, speechOptions);
    } catch (error) {
      console.error('Error starting speech:', error);
      setIsPlaying(false);
      setIsPaused(false);
      Alert.alert(
        'Speech Error',
        'Failed to start speech. Please check your device settings.',
        [{ text: 'OK' }]
      );
    }
  };

  const handlePause = () => {
    Speech.stop();
    setIsPlaying(false);
    setIsPaused(true);
  };

  const handleStop = () => {
    Speech.stop();
    setIsPlaying(false);
    setIsPaused(false);
  };

  const handleLanguageChange = (langValue: string) => {
    setSelectedLang(langValue);
    // If currently playing, restart with new language
    if (isPlaying) {
      handleStop();
      setTimeout(() => {
        handlePlay();
      }, 100);
    }
  };

  if (!visible) return null;

  return (
    <View style={[
      styles.container, 
      { 
        backgroundColor: darkMode ? '#1F2937' : '#F9FAFB',
        borderColor: darkMode ? '#374151' : '#E5E7EB'
      }
    ]}>
      <View style={styles.header}>
        <Volume2 size={20} color={darkMode ? '#FFFFFF' : '#111827'} />
        <Text style={[styles.title, { color: darkMode ? '#FFFFFF' : '#111827' }]} numberOfLines={2}>
          {title}
        </Text>
      </View>

      {/* Language Selection */}
      <View style={styles.languageSection}>
        <Text style={[styles.sectionLabel, { color: darkMode ? '#D1D5DB' : '#6B7280' }]}>
          Select Language:
        </Text>
        <View style={styles.langRow}>
          {LANGUAGES.map(lang => {
            const supported = isLanguageSupported(lang.value);
            return (
              <TouchableOpacity
                key={lang.value}
                style={[
                  styles.langButton,
                  {
                    backgroundColor: selectedLang === lang.value 
                      ? '#3B82F6' 
                      : (darkMode ? '#374151' : '#FFFFFF'),
                    borderColor: selectedLang === lang.value 
                      ? '#3B82F6' 
                      : (darkMode ? '#4B5563' : '#D1D5DB'),
                    opacity: supported ? 1 : 0.6,
                  },
                ]}
                onPress={() => handleLanguageChange(lang.value)}
                disabled={isPlaying && !isPaused}
              >
                <Text
                  style={[
                    styles.langButtonText,
                    {
                      color: selectedLang === lang.value 
                        ? '#FFFFFF' 
                        : (darkMode ? '#FFFFFF' : '#111827')
                    }
                  ]}
                >
                  {lang.label}
                  {!supported && ' ⚠️'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        
        {/* Language Support Info */}
        <Text style={[styles.supportInfo, { color: darkMode ? '#9CA3AF' : '#9CA3AF' }]}>
          {supportedLanguages.length > 0 ? 
            `${supportedLanguages.length} languages available on this device` : 
            'Loading available languages...'}
        </Text>
      </View>

      {/* Control Buttons */}
      <View style={styles.controlsSection}>
        <View style={styles.buttonRow}>
          {!isPlaying && !isPaused ? (
            <TouchableOpacity
              style={[styles.controlButton, styles.playButton]}
              onPress={handlePlay}
            >
              <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.controlButtonText}>Play</Text>
            </TouchableOpacity>
          ) : isPlaying ? (
            <TouchableOpacity
              style={[styles.controlButton, styles.pauseButton]}
              onPress={handlePause}
            >
              <Pause size={20} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.controlButtonText}>Pause</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.controlButton, styles.playButton]}
              onPress={handlePlay}
            >
              <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
              <Text style={styles.controlButtonText}>Resume</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[styles.controlButton, styles.stopButton]}
            onPress={handleStop}
            disabled={!isPlaying && !isPaused}
          >
            <Square size={20} color="#FFFFFF" fill="#FFFFFF" />
            <Text style={styles.controlButtonText}>Stop</Text>
          </TouchableOpacity>
        </View>

        {/* Status Indicator */}
        <View style={styles.statusContainer}>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: isPlaying ? '#10B981' : isPaused ? '#F59E0B' : '#6B7280' }
          ]} />
          <Text style={[styles.statusText, { color: darkMode ? '#D1D5DB' : '#6B7280' }]}>
            {isPlaying ? `Playing in ${selectedLang}...` : isPaused ? 'Paused' : 'Ready to play'}
          </Text>
        </View>
      </View>

      {/* Voice Debug Info (only in development) */}
      {__DEV__ && (
        <TouchableOpacity
          style={[styles.debugButton, { backgroundColor: darkMode ? '#374151' : '#F3F4F6' }]}
          onPress={() => {
            const voice = findBestVoice(selectedLang);
            Alert.alert(
              'Voice Debug Info',
              `Selected: ${selectedLang}\nVoice found: ${voice?.name || 'None'}\nLanguage: ${voice?.language || 'N/A'}`,
              [{ text: 'OK' }]
            );
          }}
        >
          <Text style={[styles.debugText, { color: darkMode ? '#D1D5DB' : '#6B7280' }]}>
            Debug Voice Info
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginVertical: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontWeight: '600',
    fontSize: 16,
    marginLeft: 8,
    flex: 1,
    color: '#111827',
  },
  languageSection: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 8,
  },
  langRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  langButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    minWidth: 80,
    alignItems: 'center',
  },
  langButtonText: {
    color: '#111827',
    fontWeight: '500',
    fontSize: 12,
  },
  supportInfo: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 8,
    textAlign: 'center',
  },
  controlsSection: {
    alignItems: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 100,
    justifyContent: 'center',
  },
  playButton: {
    backgroundColor: '#10B981',
  },
  pauseButton: {
    backgroundColor: '#F59E0B',
  },
  stopButton: {
    backgroundColor: '#EF4444',
  },
  controlButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 6,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#6B7280',
  },
  debugButton: {
    marginTop: 12,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  debugText: {
    fontSize: 11,
    fontWeight: '500',
  },
});