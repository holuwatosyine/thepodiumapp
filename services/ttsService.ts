import * as Speech from 'expo-speech';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface TTSVoice {
  identifier: string;
  name: string;
  language: string;
  quality: string;
}

export interface TTSSettings {
  rate: number;
  pitch: number;
  language: string;
  voice?: string;
}

export interface PlaybackState {
  isPlaying: boolean;
  isPaused: boolean;
  currentPosition: number;
  totalLength: number;
  articleId: number;
}

class TTSService {
  private currentPlayback: PlaybackState | null = null;
  private playbackListeners: ((state: PlaybackState) => void)[] = [];
  private currentText: string = '';
  private currentChunks: string[] = [];
  private currentChunkIndex: number = 0;

  // Nigerian language voices mapping
  private readonly nigerianVoices = {
    'en-NG': 'Nigerian English',
    'ha': 'Hausa',
    'yo': 'Yoruba', 
    'ig': 'Igbo',
    'pcm': 'Nigerian Pidgin'
  };

  async getAvailableVoices(): Promise<TTSVoice[]> {
    try {
      const voices = await Speech.getAvailableVoicesAsync();
      return voices.map(voice => ({
        identifier: voice.identifier,
        name: voice.name,
        language: voice.language,
        quality: voice.quality
      }));
    } catch (error) {
      console.error('Error getting voices:', error);
      return [];
    }
  }

  async getSettings(): Promise<TTSSettings> {
    try {
      const settings = await AsyncStorage.getItem('ttsSettings');
      if (settings) {
        return JSON.parse(settings);
      }
    } catch (error) {
      console.error('Error loading TTS settings:', error);
    }
    
    return {
      rate: 1.0,
      pitch: 1.0,
      language: 'en-NG'
    };
  }

  async saveSettings(settings: TTSSettings): Promise<void> {
    try {
      await AsyncStorage.setItem('ttsSettings', JSON.stringify(settings));
    } catch (error) {
      console.error('Error saving TTS settings:', error);
    }
  }

  private chunkText(text: string): string[] {
    // Remove HTML tags and clean text
    const cleanText = text.replace(/<[^>]*>/g, '').trim();
    
    // Split into sentences for better control
    const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    // Group sentences into chunks of ~200 words
    const chunks: string[] = [];
    let currentChunk = '';
    
    for (const sentence of sentences) {
      const words = sentence.trim().split(/\s+/);
      if (currentChunk.split(/\s+/).length + words.length > 200 && currentChunk) {
        chunks.push(currentChunk.trim() + '.');
        currentChunk = sentence.trim();
      } else {
        currentChunk += (currentChunk ? ' ' : '') + sentence.trim();
      }
    }
    
    if (currentChunk) {
      chunks.push(currentChunk.trim() + '.');
    }
    
    return chunks;
  }

  async speak(text: string, articleId: number, settings?: Partial<TTSSettings>): Promise<void> {
    try {
      const ttsSettings = { ...(await this.getSettings()), ...settings };
      
      this.currentText = text;
      this.currentChunks = this.chunkText(text);
      this.currentChunkIndex = 0;
      
      this.currentPlayback = {
        isPlaying: true,
        isPaused: false,
        currentPosition: 0,
        totalLength: this.currentChunks.length,
        articleId
      };
      
      this.notifyListeners();
      await this.speakChunk(ttsSettings);
    } catch (error) {
      console.error('Error starting TTS:', error);
      this.stop();
    }
  }

  private async speakChunk(settings: TTSSettings): Promise<void> {
    if (this.currentChunkIndex >= this.currentChunks.length) {
      this.stop();
      return;
    }

    const chunk = this.currentChunks[this.currentChunkIndex];
    
    await Speech.speak(chunk, {
      language: settings.language,
      pitch: settings.pitch,
      rate: settings.rate,
      voice: settings.voice,
      onStart: () => {
        if (this.currentPlayback) {
          this.currentPlayback.isPlaying = true;
          this.currentPlayback.isPaused = false;
          this.notifyListeners();
        }
      },
      onDone: () => {
        this.currentChunkIndex++;
        if (this.currentPlayback) {
          this.currentPlayback.currentPosition = this.currentChunkIndex;
          this.notifyListeners();
        }
        this.speakChunk(settings);
      },
      onStopped: () => {
        if (this.currentPlayback) {
          this.currentPlayback.isPlaying = false;
          this.notifyListeners();
        }
      },
      onError: (error) => {
        console.error('TTS Error:', error);
        this.stop();
      }
    });
  }

  async pause(): Promise<void> {
    try {
      await Speech.stop();
      if (this.currentPlayback) {
        this.currentPlayback.isPlaying = false;
        this.currentPlayback.isPaused = true;
        this.notifyListeners();
      }
    } catch (error) {
      console.error('Error pausing TTS:', error);
    }
  }

  async resume(): Promise<void> {
    try {
      if (this.currentPlayback && this.currentPlayback.isPaused) {
        const settings = await this.getSettings();
        await this.speakChunk(settings);
      }
    } catch (error) {
      console.error('Error resuming TTS:', error);
    }
  }

  async stop(): Promise<void> {
    try {
      await Speech.stop();
      this.currentPlayback = null;
      this.currentText = '';
      this.currentChunks = [];
      this.currentChunkIndex = 0;
      this.notifyListeners();
    } catch (error) {
      console.error('Error stopping TTS:', error);
    }
  }

  async skipForward(): Promise<void> {
    if (this.currentPlayback && this.currentChunkIndex < this.currentChunks.length - 1) {
      await Speech.stop();
      this.currentChunkIndex++;
      this.currentPlayback.currentPosition = this.currentChunkIndex;
      const settings = await this.getSettings();
      await this.speakChunk(settings);
    }
  }

  async skipBackward(): Promise<void> {
    if (this.currentPlayback && this.currentChunkIndex > 0) {
      await Speech.stop();
      this.currentChunkIndex--;
      this.currentPlayback.currentPosition = this.currentChunkIndex;
      const settings = await this.getSettings();
      await this.speakChunk(settings);
    }
  }

  async setPlaybackRate(rate: number): Promise<void> {
    const settings = await this.getSettings();
    settings.rate = Math.max(0.1, Math.min(3.0, rate));
    await this.saveSettings(settings);
    
    if (this.currentPlayback?.isPlaying) {
      await this.pause();
      await this.resume();
    }
  }

  getCurrentPlayback(): PlaybackState | null {
    return this.currentPlayback;
  }

  addPlaybackListener(listener: (state: PlaybackState) => void): void {
    this.playbackListeners.push(listener);
  }

  removePlaybackListener(listener: (state: PlaybackState) => void): void {
    this.playbackListeners = this.playbackListeners.filter(l => l !== listener);
  }

  private notifyListeners(): void {
    if (this.currentPlayback) {
      this.playbackListeners.forEach(listener => listener(this.currentPlayback!));
    }
  }

  async isSpeaking(): Promise<boolean> {
    return Speech.isSpeakingAsync();
  }
}

export const ttsService = new TTSService();