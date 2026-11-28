import React, { useState, useRef, useEffect } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Asset } from 'expo-asset';
import { Colors } from '../theme/colors';

const VIDEO_MODULE = require('../../assets/intro-web.mp4');

export default function LandingScreen({ onEnter }: { onEnter: () => void }) {
  const [muted, setMuted] = useState(true);
  const webVideoRef = useRef<HTMLVideoElement | null>(null);

  const player = useVideoPlayer(Platform.OS === 'web' ? null : VIDEO_MODULE, (p) => {
    p.loop = false;
    p.muted = false;
    p.play();
  });

  useEffect(() => {
    if (Platform.OS === 'web' || !player) return;
    const sub = player.addListener('playToEnd', () => {
      onEnter();
    });
    return () => sub.remove();
  }, [player, onEnter]);

  if (Platform.OS === 'web') {
    const webVideoUri = Asset.fromModule(VIDEO_MODULE).uri;

    const handleWebUnmute = () => {
      const vid = webVideoRef.current;
      if (!vid) return;
      const nextMuted = !vid.muted;
      vid.muted = nextMuted;
      vid.volume = 1.0;
      vid.play().catch(() => {});
      setMuted(nextMuted);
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
          ref={webVideoRef}
          src={webVideoUri}
          autoPlay
          muted={muted}
          playsInline
          onEnded={() => onEnter()}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />

        {/* Top-right native HTML buttons so clicks & audio unlock 100% */}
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
            onClick={handleWebUnmute}
            style={{
              backgroundColor: 'rgba(20, 17, 15, 0.78)',
              color: '#FBF7F2',
              border: '1px solid rgba(255,255,255,0.3)',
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
            onClick={() => onEnter()}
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
            Skip Intro →
          </button>
        </div>

        {/* Bottom editorial caption */}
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
          <div
            style={{
              color: Colors.accentSoft,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 2,
              marginBottom: 8,
            }}
          >
            ORIGINALS
          </div>
          <div
            style={{
              color: '#FBF7F2',
              fontSize: 26,
              fontWeight: 700,
              lineHeight: '34px',
              maxWidth: 560,
            }}
          >
            Daily reflection, held private—consistency proven on Solana.
          </div>
        </div>
      </div>
    );
  }

  return (
    <View style={styles.container}>
      <VideoView
        style={styles.video}
        player={player}
        contentFit="cover"
        nativeControls={false}
      />
      <View style={styles.topBar}>
        <Pressable onPress={() => onEnter()} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip Intro →</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#14110F' },
  video: { ...StyleSheet.absoluteFillObject },
  topBar: {
    position: 'absolute',
    top: 48,
    right: 24,
    zIndex: 10,
  },
  skipBtn: {
    backgroundColor: Colors.accent,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
  },
  skipText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
});
