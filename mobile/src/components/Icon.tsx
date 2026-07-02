/**
 * Resono icon set — hand-tuned 24×24 strokes (rounded caps, 1.8px) drawn with
 * react-native-svg so the whole app shares one line language. Several glyphs
 * (recap VU bars, sliders-as-settings, echo radio) come straight from the
 * analog-audio identity.
 */
import React from 'react';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { palette } from '../theme';

export type IconName =
  | 'home' | 'search' | 'library' | 'recap' | 'sliders'
  | 'play' | 'pause' | 'skipNext' | 'skipPrev' | 'shuffle' | 'repeat'
  | 'heart' | 'heartFilled' | 'download' | 'downloaded' | 'check'
  | 'close' | 'plus' | 'dots' | 'share' | 'chevronDown' | 'chevronRight'
  | 'arrowUp' | 'arrowDown' | 'trash' | 'queue' | 'lock' | 'globe'
  | 'logout' | 'music' | 'radio' | 'edit' | 'link';

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
};

export function Icon({ name, size = 22, color = palette.ink, strokeWidth = 1.8 }: Props) {
  const s = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' as const };
  const f = { fill: color };

  const body = (() => {
    switch (name) {
      case 'home':
        return (<>
          <Path d="M3 10l9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" {...s} />
          <Path d="M9 21v-8h6v8" {...s} />
        </>);
      case 'search':
        return (<>
          <Circle cx={11} cy={11} r={7.5} {...s} />
          <Line x1={21} y1={21} x2={16.4} y2={16.4} {...s} />
        </>);
      case 'library':
        return (<>
          <Path d="M5 4v16" {...s} />
          <Path d="M10 4v16" {...s} />
          <Path d="M14.5 5l4.3 14.5" {...s} />
        </>);
      case 'recap':
        return (<>
          <Path d="M5 19v-6" {...s} />
          <Path d="M10 19V5" {...s} />
          <Path d="M15 19v-9" {...s} />
          <Path d="M20 19v-4" {...s} />
        </>);
      case 'sliders':
        return (<>
          <Path d="M5 21v-6M5 11V3" {...s} />
          <Path d="M12 21v-9M12 8V3" {...s} />
          <Path d="M19 21v-4M19 13V3" {...s} />
          <Line x1={2.6} y1={13} x2={7.4} y2={13} {...s} />
          <Line x1={9.6} y1={10} x2={14.4} y2={10} {...s} />
          <Line x1={16.6} y1={15} x2={21.4} y2={15} {...s} />
        </>);
      case 'play':
        return <Path d="M8 5.3c0-.9 1-1.5 1.8-1L19 11a1.2 1.2 0 0 1 0 2L9.8 19.7c-.8.5-1.8-.1-1.8-1z" {...f} />;
      case 'pause':
        return (<>
          <Rect x={6.5} y={4.5} width={3.8} height={15} rx={1.4} {...f} />
          <Rect x={13.7} y={4.5} width={3.8} height={15} rx={1.4} {...f} />
        </>);
      case 'skipNext':
        return (<>
          <Path d="M5.5 6.2c0-.9 1-1.5 1.8-1L15 11a1.2 1.2 0 0 1 0 2l-7.7 5.8c-.8.5-1.8-.1-1.8-1z" {...f} />
          <Rect x={17} y={5} width={2.6} height={14} rx={1.3} {...f} />
        </>);
      case 'skipPrev':
        return (<>
          <Path d="M18.5 6.2c0-.9-1-1.5-1.8-1L9 11a1.2 1.2 0 0 0 0 2l7.7 5.8c.8.5 1.8-.1 1.8-1z" {...f} />
          <Rect x={4.4} y={5} width={2.6} height={14} rx={1.3} {...f} />
        </>);
      case 'shuffle':
        return (<>
          <Path d="M3 7h2.8c1.9 0 3.6.9 4.7 2.4l2.9 5.2A5.8 5.8 0 0 0 18.2 17H21" {...s} />
          <Path d="M3 17h2.8c1.3 0 2.5-.4 3.4-1.2" {...s} />
          <Path d="M14.6 8.1A5.8 5.8 0 0 1 18.2 7H21" {...s} />
          <Path d="M18.5 4.5L21 7l-2.5 2.5" {...s} />
          <Path d="M18.5 14.5L21 17l-2.5 2.5" {...s} />
        </>);
      case 'repeat':
        return (<>
          <Path d="M17 2.5L20.5 6 17 9.5" {...s} />
          <Path d="M3.5 11.5V10A4 4 0 0 1 7.5 6h13" {...s} />
          <Path d="M7 21.5L3.5 18 7 14.5" {...s} />
          <Path d="M20.5 12.5V14a4 4 0 0 1-4 4h-13" {...s} />
        </>);
      case 'heart':
        return <Path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0l-1.4 1.3-1.4-1.3a5.2 5.2 0 1 0-7.3 7.4l8.7 8.4 8.8-8.4a5.2 5.2 0 0 0 0-7.4z" {...s} />;
      case 'heartFilled':
        return <Path d="M20.8 5.6a5.2 5.2 0 0 0-7.4 0l-1.4 1.3-1.4-1.3a5.2 5.2 0 1 0-7.3 7.4l8.7 8.4 8.8-8.4a5.2 5.2 0 0 0 0-7.4z" {...f} />;
      case 'download':
        return (<>
          <Path d="M21 15v3a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18v-3" {...s} />
          <Path d="M7.5 10.5L12 15l4.5-4.5" {...s} />
          <Path d="M12 15V3.5" {...s} />
        </>);
      case 'downloaded':
        return (<>
          <Circle cx={12} cy={12} r={9} {...f} opacity={0.18} />
          <Circle cx={12} cy={12} r={9} {...s} />
          <Path d="M8 12.2l2.7 2.8L16 9.4" {...s} />
        </>);
      case 'check':
        return <Path d="M20 6.5L9.4 17 4 11.7" {...s} />;
      case 'close':
        return (<>
          <Line x1={6} y1={6} x2={18} y2={18} {...s} />
          <Line x1={18} y1={6} x2={6} y2={18} {...s} />
        </>);
      case 'plus':
        return (<>
          <Line x1={12} y1={5} x2={12} y2={19} {...s} />
          <Line x1={5} y1={12} x2={19} y2={12} {...s} />
        </>);
      case 'dots':
        return (<>
          <Circle cx={5} cy={12} r={1.6} {...f} />
          <Circle cx={12} cy={12} r={1.6} {...f} />
          <Circle cx={19} cy={12} r={1.6} {...f} />
        </>);
      case 'share':
        return (<>
          <Circle cx={18} cy={5.5} r={2.6} {...s} />
          <Circle cx={6} cy={12} r={2.6} {...s} />
          <Circle cx={18} cy={18.5} r={2.6} {...s} />
          <Line x1={8.4} y1={10.8} x2={15.6} y2={6.8} {...s} />
          <Line x1={8.4} y1={13.2} x2={15.6} y2={17.2} {...s} />
        </>);
      case 'chevronDown':
        return <Path d="M6 9.5l6 6 6-6" {...s} />;
      case 'chevronRight':
        return <Path d="M9.5 6l6 6-6 6" {...s} />;
      case 'arrowUp':
        return (<>
          <Line x1={12} y1={19} x2={12} y2={5.5} {...s} />
          <Path d="M6 11l6-6 6 6" {...s} />
        </>);
      case 'arrowDown':
        return (<>
          <Line x1={12} y1={5} x2={12} y2={18.5} {...s} />
          <Path d="M6 13l6 6 6-6" {...s} />
        </>);
      case 'trash':
        return (<>
          <Path d="M3.5 6.5h17" {...s} />
          <Path d="M8.5 6.5v-2a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5v2" {...s} />
          <Path d="M18.5 6.5l-.9 13a2 2 0 0 1-2 1.9H8.4a2 2 0 0 1-2-1.9l-.9-13" {...s} />
          <Line x1={10} y1={11} x2={10} y2={17} {...s} />
          <Line x1={14} y1={11} x2={14} y2={17} {...s} />
        </>);
      case 'queue':
        return (<>
          <Line x1={9} y1={6} x2={21} y2={6} {...s} />
          <Line x1={9} y1={12} x2={21} y2={12} {...s} />
          <Line x1={9} y1={18} x2={21} y2={18} {...s} />
          <Circle cx={4.5} cy={6} r={1.3} {...f} />
          <Circle cx={4.5} cy={12} r={1.3} {...f} />
          <Circle cx={4.5} cy={18} r={1.3} {...f} />
        </>);
      case 'lock':
        return (<>
          <Rect x={4} y={10.5} width={16} height={10} rx={2.2} {...s} />
          <Path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" {...s} />
        </>);
      case 'globe':
        return (<>
          <Circle cx={12} cy={12} r={9} {...s} />
          <Path d="M3 12h18" {...s} />
          <Path d="M12 3a13.5 13.5 0 0 1 3.6 9A13.5 13.5 0 0 1 12 21a13.5 13.5 0 0 1-3.6-9A13.5 13.5 0 0 1 12 3z" {...s} />
        </>);
      case 'logout':
        return (<>
          <Path d="M9.5 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.5" {...s} />
          <Path d="M16 16.5L20.5 12 16 7.5" {...s} />
          <Line x1={20} y1={12} x2={9.5} y2={12} {...s} />
        </>);
      case 'music':
        return (<>
          <Path d="M9.5 17.5V5.8l11-2v11.5" {...s} />
          <Circle cx={6.7} cy={17.5} r={2.8} {...s} />
          <Circle cx={17.7} cy={15.3} r={2.8} {...s} />
        </>);
      case 'radio':
        return (<>
          <Circle cx={12} cy={12} r={2} {...f} />
          <Path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4" {...s} />
          <Path d="M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5" {...s} />
        </>);
      case 'edit':
        return (<>
          <Path d="M12 20h9" {...s} />
          <Path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" {...s} />
        </>);
      case 'link':
        return (<>
          <Path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" {...s} />
          <Path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" {...s} />
        </>);
    }
  })();

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body}
    </Svg>
  );
}
