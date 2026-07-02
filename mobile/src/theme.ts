/**
 * Resono design tokens — "warm analog signal".
 *
 * Identity: Latin resono, "I resound". The palette comes from analog audio
 * hardware — charred walnut amp cabinets, crema-white paper cones, and the
 * amber glow of a VU meter. No pure black, no neon. Fraunces (a soft, warm
 * serif) carries display moments; Manrope does the quiet UI work.
 */

export const palette = {
  /** Charred walnut — app background. Warm, never pure black. */
  bg: '#100C0A',
  /** Raised surface — cards, sheets. */
  surface: '#1B1512',
  /** Highest surface — pressed rows, inputs, chips. */
  surfaceHigh: '#28201A',
  /** Hairline dividers and strokes. */
  line: '#3A2D23',
  /** Crema — primary ink. */
  ink: '#F5EDE3',
  /** Muted ink — secondary text. */
  inkMuted: '#A18D7C',
  /** Faint ink — tertiary text, disabled. */
  inkFaint: '#6E5E50',
  /** VU-meter amber — the signal color. Play states, accents, progress. */
  ember: '#FFA03F',
  /** Deep ember — gradient partner, warm depth. */
  emberDeep: '#D14D28',
  /** Translucent ember wash for active chips / toggles. */
  emberSoft: 'rgba(255, 160, 63, 0.16)',
  /** Errors and destructive actions. */
  danger: '#E5573F',
  /** Ink on top of ember fills. */
  onEmber: '#221108',
} as const;

export const font = {
  /** Fraunces — display serif. Greetings, screen titles, recap heroes only. */
  display: 'Fraunces_600SemiBold',
  displayBlack: 'Fraunces_900Black',
  displayItalic: 'Fraunces_500Medium_Italic',
  /** Manrope — UI voice. */
  body: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

export const type = {
  hero: { fontFamily: font.display, fontSize: 34, lineHeight: 40, color: palette.ink },
  title: { fontFamily: font.display, fontSize: 24, lineHeight: 30, color: palette.ink },
  heading: { fontFamily: font.bold, fontSize: 17, lineHeight: 22, color: palette.ink },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: palette.ink },
  bodyMedium: { fontFamily: font.medium, fontSize: 15, lineHeight: 21, color: palette.ink },
  sub: { fontFamily: font.medium, fontSize: 13, lineHeight: 18, color: palette.inkMuted },
  caption: { fontFamily: font.semibold, fontSize: 11, lineHeight: 14, color: palette.inkMuted, letterSpacing: 0.8, textTransform: 'uppercase' as const },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 18, xl: 26, pill: 999 } as const;

/** Fixed layout metrics shared by tab bar / mini player / corner ads. */
export const metrics = {
  tabBarHeight: 60,
  miniPlayerHeight: 60,
} as const;
