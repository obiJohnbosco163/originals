import 'react-native-get-random-values';
import { Buffer } from 'buffer';
global.Buffer = global.Buffer || Buffer;

import React, { useState, useRef } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Asset } from 'expo-asset';
import CheckInScreen from '../src/screens/CheckInScreen';
import ReflectionScreen from '../src/screens/ReflectionScreen';
import HistoryScreen from '../src/screens/HistoryScreen';
import BadgesScreen from '../src/screens/BadgesScreen';
import { Colors } from '../src/theme/colors';

const VIDEO_MODULE = require('../assets/intro-web.mp4');
type TabName = 'Check-In' | 'Reflection' | 'History' | 'Badges';

export default function Index() {
  // Change to true temporarily if you ever want to jump straight to the app on reload
  const [entered, setEntered] = useState(false);
  const [muted, setMuted] = useState(true);
  const [activeTab, setActiveTab] = useState<TabName>('Check-In');
  const [reflectionParams, setReflectionParams] = useState<any>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const fakeNavigation = {
    navigate: (screen: TabName, params?: any) => {
      if (params) setReflectionParams(params);
      setActiveTab(screen);
    },
  };

  if (!entered && Platform.OS === 'web') {
    const videoUri = Asset.fromModule(VIDEO_MODULE).uri;

    const handleUnmute = () => {
      const vid = videoRef.current;
      if (!vid) return;
      vid.muted = !vid.muted;
      vid.volume = 1.0;
      vid.play().catch(() => {});
      setMuted(vid.muted);
    };

    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: '#14110F',
          zIndex: 9999,
          overflow: 'hidden',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <video
          ref={videoRef}
          src={videoUri}
          autoPlay
          muted={muted}
          playsInline
          onEnded={() => setEntered(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />

        <div
          style={{
            position: 'relative',
            zIndex: 10000,
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 12,
            padding: 24,
          }}
        >
          <button
            type="button"
            onClick={handleUnmute}
            style={{
              backgroundColor: 'rgba(20, 17, 15, 0.85)',
              color: '#FBF7F2',
              border: '1px solid rgba(255,255,255,0.35)',
              borderRadius: 20,
              padding: '10px 18px',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {muted ? 'Unmute Audio' : 'Mute Audio'}
          </button>

          <button
            type="button"
            onClick={() => setEntered(true)}
            style={{
              backgroundColor: Colors.accent,
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 20,
              padding: '10px 20px',
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Enter Originals →
          </button>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 10000,
            padding: '32px 32px 48px',
            background: 'linear-gradient(transparent, rgba(20,17,15,0.85))',
            pointerEvents: 'none',
          }}
        >
          <div style={{ color: Colors.accentSoft, fontSize: 12, fontWeight: 700, letterSpacing: 2, marginBottom: 8 }}>
            ORIGINALS
          </div>
          <div style={{ color: '#FBF7F2', fontSize: 26, fontWeight: 700, lineHeight: '34px', maxWidth: 560 }}>
            Daily reflection, held private—consistency proven on Solana.
          </div>
        </div>
      </div>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={{ flex: 1, maxWidth: 680, width: '100%', alignSelf: 'center' }}>
        {activeTab === 'Check-In' && <CheckInScreen navigation={fakeNavigation} />}
        {activeTab === 'Reflection' && (
          <ReflectionScreen route={{ params: reflectionParams }} navigation={fakeNavigation} />
        )}
        {activeTab === 'History' && <HistoryScreen />}
        {activeTab === 'Badges' && <BadgesScreen />}
      </View>

      <View
        style={{
          flexDirection: 'row',
          backgroundColor: Colors.card,
          borderTopWidth: 1,
          borderTopColor: Colors.border,
          paddingVertical: 14,
          paddingHorizontal: 8,
        }}
      >
        {(['Check-In', 'Reflection', 'History', 'Badges'] as TabName[]).map((tab) => {
          const active = activeTab === tab;
          return (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={{ flex: 1, alignItems: 'center', paddingVertical: 6 }}
            >
              <Text
                style={{
                  color: active ? Colors.accent : Colors.textSecondary,
                  fontWeight: active ? '700' : '500',
                  fontSize: 14,
                }}
              >
                {tab}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
