/**
 * Recap — Spotify-Wrapped-style cards rendered from GET /stats/recap.
 * Minutes hero, top artist, top-5 tracks, genre donut (SVG), hour-of-day
 * bars, and listening streak.
 */
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { font, palette, radius, space, type } from '../theme';
import type { Recap } from '../types';

const CARD_GAP = space.lg;

/** Ordered warm ramp for genre segments — stays inside the ember family. */
const GENRE_COLORS = ['#FFA03F', '#D14D28', '#F5C97B', '#8C5B3F', '#FFE0B8', '#A6552F'];

function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

function MinutesHero({ recap, periodLabel }: { recap: Recap; periodLabel: string }) {
  return (
    <View style={styles.heroWrap}>
      <LinearGradient
        colors={[palette.emberDeep, 'rgba(209,77,40,0.0)']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Text style={type.caption}>{periodLabel} in sound</Text>
      <Text style={styles.heroNumber}>{Math.round(recap.minutesListened).toLocaleString()}</Text>
      <Text style={styles.heroUnit}>minutes listened</Text>
      <View style={styles.heroStats}>
        <View style={styles.heroStat}>
          <Text style={styles.heroStatValue}>{recap.songsPlayed.toLocaleString()}</Text>
          <Text style={type.caption}>plays</Text>
        </View>
        <View style={styles.heroStat}>
          <Text style={styles.heroStatValue}>{recap.uniqueSongs.toLocaleString()}</Text>
          <Text style={type.caption}>different songs</Text>
        </View>
        <View style={styles.heroStat}>
          <Text style={styles.heroStatValue}>{recap.streakDays}</Text>
          <Text style={type.caption}>day streak</Text>
        </View>
      </View>
    </View>
  );
}

function TopArtistCard({ recap }: { recap: Recap }) {
  const top = recap.topArtists[0];
  if (!top) return null;
  return (
    <Card>
      <Text style={type.caption}>Top artist</Text>
      <Text style={styles.artistName}>{top.author}</Text>
      <Text style={type.sub}>
        {top.plays} plays · {Math.round(top.minutes)} minutes
      </Text>
      {recap.topArtists.slice(1, 5).map((a, i) => (
        <View key={a.author} style={styles.rankRow}>
          <Text style={styles.rankNum}>{i + 2}</Text>
          <Text numberOfLines={1} style={[type.bodyMedium, { flex: 1 }]}>{a.author}</Text>
          <Text style={type.sub}>{Math.round(a.minutes)} min</Text>
        </View>
      ))}
    </Card>
  );
}

function TopTracksCard({ recap }: { recap: Recap }) {
  const top5 = recap.topTracks.slice(0, 5);
  if (top5.length === 0) return null;
  return (
    <Card>
      <Text style={[type.caption, { marginBottom: space.md }]}>Songs on repeat</Text>
      {top5.map((t, i) => (
        <View key={t.videoId} style={styles.rankRow}>
          <Text style={styles.rankNum}>{i + 1}</Text>
          <Image source={{ uri: t.thumbnailUrl }} style={styles.trackArt} contentFit="cover" />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={type.bodyMedium}>{t.title}</Text>
            <Text numberOfLines={1} style={type.sub}>{t.author}</Text>
          </View>
          <Text style={type.sub}>{t.plays}×</Text>
        </View>
      ))}
    </Card>
  );
}

/** Genre donut — SVG stroke segments over a quiet track ring. */
function GenreDonut({ recap }: { recap: Recap }) {
  const genres = recap.genres.filter((g) => g.percent > 0).slice(0, 6);
  if (genres.length === 0) return null;
  const size = 132;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <Card>
      <Text style={[type.caption, { marginBottom: space.md }]}>What it sounded like</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xl }}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={palette.surfaceHigh} strokeWidth={stroke} fill="none" />
          {genres.map((g, i) => {
            const len = (g.percent / 100) * c;
            const el = (
              <Circle
                key={g.genre}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={GENRE_COLORS[i % GENRE_COLORS.length]}
                strokeWidth={stroke}
                strokeDasharray={`${Math.max(len - 2, 1)} ${c}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
                fill="none"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
            offset += len;
            return el;
          })}
        </Svg>
        <View style={{ flex: 1, gap: 7 }}>
          {genres.map((g, i) => (
            <View key={g.genre} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={[styles.swatch, { backgroundColor: GENRE_COLORS[i % GENRE_COLORS.length] }]} />
              <Text numberOfLines={1} style={[type.sub, { flex: 1, color: palette.ink }]}>{g.genre}</Text>
              <Text style={type.sub}>{Math.round(g.percent)}%</Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}

/** Hour-of-day bars — a 24-bar VU strip. */
function HourBars({ recap }: { recap: Recap }) {
  const hours = recap.listeningByHour;
  if (!hours?.length) return null;
  const max = Math.max(...hours, 1);
  const w = 10;
  const gap = 2.4;
  const h = 86;
  const peakHour = hours.indexOf(Math.max(...hours));

  return (
    <Card>
      <Text style={type.caption}>When you listened</Text>
      <Text style={[type.bodyMedium, { marginTop: 4, marginBottom: space.md }]}>
        Loudest around {peakHour}:00
      </Text>
      <Svg width={24 * (w + gap)} height={h} style={{ alignSelf: 'center' }}>
        {hours.map((v, i) => {
          const barH = Math.max((v / max) * (h - 14), 2);
          return (
            <Rect
              key={i}
              x={i * (w + gap)}
              y={h - 14 - barH}
              width={w}
              height={barH}
              rx={2}
              fill={i === peakHour ? palette.ember : palette.surfaceHigh}
              stroke={i === peakHour ? undefined : palette.line}
              strokeWidth={0.5}
            />
          );
        })}
      </Svg>
      <View style={styles.hourLabels}>
        {['0', '6', '12', '18', '23'].map((l) => (
          <Text key={l} style={[type.caption, { fontSize: 10 }]}>{l}</Text>
        ))}
      </View>
    </Card>
  );
}

export function RecapCards({ recap, periodLabel }: { recap: Recap; periodLabel: string }) {
  return (
    <View style={{ gap: CARD_GAP }}>
      <MinutesHero recap={recap} periodLabel={periodLabel} />
      <TopArtistCard recap={recap} />
      <TopTracksCard recap={recap} />
      <GenreDonut recap={recap} />
      <HourBars recap={recap} />
    </View>
  );
}

/** Plain-text summary for the native share sheet. */
export function recapShareText(recap: Recap, periodLabel: string): string {
  const topTrack = recap.topTracks[0];
  const topArtist = recap.topArtists[0];
  const lines = [
    `My ${periodLabel.toLowerCase()} on Resono: ${Math.round(recap.minutesListened).toLocaleString()} minutes of music.`,
    topArtist ? `Top artist: ${topArtist.author}` : null,
    topTrack ? `On repeat: ${topTrack.title} — ${topTrack.author} (${topTrack.plays}×)` : null,
    recap.streakDays > 1 ? `${recap.streakDays}-day listening streak.` : null,
  ];
  return lines.filter(Boolean).join('\n');
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: palette.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    padding: space.xl,
  },
  heroWrap: {
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.line,
    padding: space.xl,
    overflow: 'hidden',
    backgroundColor: palette.surface,
  },
  heroNumber: {
    fontFamily: font.displayBlack,
    fontSize: 72,
    lineHeight: 80,
    color: palette.ink,
    marginTop: space.sm,
    letterSpacing: -2,
  },
  heroUnit: { fontFamily: font.displayItalic, fontSize: 18, color: palette.ink, opacity: 0.9 },
  heroStats: { flexDirection: 'row', gap: space.xl, marginTop: space.xl },
  heroStat: { gap: 2 },
  heroStatValue: { fontFamily: font.bold, fontSize: 18, color: palette.ink },
  artistName: { fontFamily: font.display, fontSize: 32, lineHeight: 40, color: palette.ember, marginVertical: 4 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md },
  rankNum: { fontFamily: font.displayBlack, fontSize: 16, color: palette.inkFaint, width: 18, textAlign: 'center' },
  trackArt: { width: 38, height: 38, borderRadius: radius.sm, backgroundColor: palette.surfaceHigh },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  hourLabels: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 2, marginTop: 2 },
});
