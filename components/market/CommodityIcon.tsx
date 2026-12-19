import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { colors } from '@/constants/uzhavu-theme';
import type { CommodityId } from '@/services/market';

interface CommodityIconProps {
  id: CommodityId;
  size?: number;
}

const BG_MAP: Record<CommodityId, string> = {
  paddy: colors.skyCream,
  rice: colors.cream,
  tomato: '#FFE4DC',
  onion: '#F7E3EC',
  banana: '#FFF4C8',
  coconut: '#E2F1E6',
  groundnut: '#F9EAD3',
  sugarcane: '#E5F2D9',
  cotton: colors.waterLight,
  turmeric: '#FFF0C2',
  maize: '#FFF4C8',
  brinjal: '#EFE4F6',
  green_chilli: '#E3F2DB',
  potato: '#F5E8D5',
};

/**
 * Uzhavu-styled flat SVG produce illustration for all 14 supported commodities.
 */
export function CommodityIcon({ id, size = 36 }: CommodityIconProps) {
  const s = colors.brown;

  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          backgroundColor: BG_MAP[id],
        },
      ]}
    >
      <Svg width={size * 0.72} height={size * 0.72} viewBox="0 0 24 24">
        {id === 'tomato' ? (
          <>
            <Circle cx={12} cy={13.5} r={7} fill="#E24B2B" stroke={s} strokeWidth={1.8} />
            <Path
              d="M12 6.5 C10 4.5 8 5.5 7 7 C9.5 7.2 10.8 7.5 12 8.5 C13.2 7.5 14.5 7.2 17 7 C16 5.5 14 4.5 12 6.5 Z"
              fill={colors.palm}
              stroke={s}
              strokeWidth={1.4}
              strokeLinejoin="round"
            />
          </>
        ) : id === 'paddy' ? (
          <>
            <Path d="M12 20 V6" stroke={s} strokeWidth={1.8} strokeLinecap="round" />
            <Ellipse cx={8.5} cy={8.5} rx={2.3} ry={1.4} transform="rotate(-35 8.5 8.5)" fill={colors.turmeric} stroke={s} strokeWidth={1.3} />
            <Ellipse cx={15.5} cy={8.5} rx={2.3} ry={1.4} transform="rotate(35 15.5 8.5)" fill={colors.turmeric} stroke={s} strokeWidth={1.3} />
            <Ellipse cx={8.5} cy={12.5} rx={2.3} ry={1.4} transform="rotate(-35 8.5 12.5)" fill={colors.turmeric} stroke={s} strokeWidth={1.3} />
            <Ellipse cx={15.5} cy={12.5} rx={2.3} ry={1.4} transform="rotate(35 15.5 12.5)" fill={colors.turmeric} stroke={s} strokeWidth={1.3} />
          </>
        ) : id === 'rice' ? (
          <>
            <Path d="M5 13 A7 7 0 0 0 19 13 Z" fill={colors.sunset} stroke={s} strokeWidth={1.8} strokeLinejoin="round" />
            <Path d="M6.5 12.5 C8 9.5 16 9.5 17.5 12.5" fill={colors.white} stroke={s} strokeWidth={1.6} />
            <Circle cx={10} cy={10.5} r={1} fill={colors.brown} />
            <Circle cx={13.5} cy={10.2} r={1} fill={colors.brown} />
          </>
        ) : id === 'onion' ? (
          <>
            <Path
              d="M12 4.5 C12 4.5 18 9.5 18 14 A6 6 0 0 1 6 14 C6 9.5 12 4.5 12 4.5 Z"
              fill="#B94B78"
              stroke={s}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            <Path d="M12 6 C10.5 10.5 10.5 16 12 19.5" stroke="#EAD4DE" strokeWidth={1.3} fill="none" />
          </>
        ) : id === 'banana' ? (
          <Path
            d="M5 16 C8 19 16.5 17 18.5 6.5 C16.5 8 15 11.5 11.5 13.5 C8.5 15 6.5 15 5 16 Z"
            fill={colors.turmeric}
            stroke={s}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        ) : id === 'coconut' ? (
          <>
            <Circle cx={12} cy={12.5} r={7} fill="#6F4427" stroke={s} strokeWidth={1.8} />
            <Circle cx={10} cy={10} r={1} fill={colors.cream} />
            <Circle cx={13.5} cy={10} r={1} fill={colors.cream} />
            <Circle cx={11.8} cy={12.5} r={1} fill={colors.cream} />
          </>
        ) : id === 'groundnut' ? (
          <Path
            d="M8.5 7.5 C6.5 7.5 5 9.2 5 11 C5 12.2 5.8 13.3 7 13.8 C6.5 14.5 6.3 15.4 6.7 16.5 C7.5 18.2 9.6 18.8 11.2 17.8 C12.1 17.3 12.7 16.5 13 15.7 C13.8 15.7 14.7 15.4 15.5 14.7 C17.3 13.2 18.5 11 18.2 9 C17.9 7 16.1 5.8 14.2 6.2 C13 6.5 12.2 7.4 11.7 8.1 C10.8 7.7 9.7 7.5 8.5 7.5 Z"
            fill="#DBA668"
            stroke={s}
            strokeWidth={1.7}
            strokeLinejoin="round"
          />
        ) : id === 'sugarcane' ? (
          <>
            <Rect x={9.5} y={4} width={5} height={16} rx={2} fill={colors.fieldGreen} stroke={s} strokeWidth={1.8} />
            <Path d="M9.5 9.5 H14.5 M9.5 14.5 H14.5" stroke={s} strokeWidth={1.6} />
          </>
        ) : id === 'cotton' ? (
          <>
            <Circle cx={9} cy={11.5} r={3.5} fill={colors.white} stroke={s} strokeWidth={1.6} />
            <Circle cx={15} cy={11.5} r={3.5} fill={colors.white} stroke={s} strokeWidth={1.6} />
            <Circle cx={12} cy={8.5} r={3.5} fill={colors.white} stroke={s} strokeWidth={1.6} />
            <Path d="M7 15.5 Q12 19 17 15.5" fill="none" stroke={colors.palm} strokeWidth={2} strokeLinecap="round" />
          </>
        ) : id === 'turmeric' ? (
          <>
            <Path
              d="M6 16 C6 12 9 9.5 12 9.5 C15 9.5 18 11.5 18 14 C18 16.5 14.5 18 10 18 C7.5 18 6 17 6 16 Z"
              fill="#E59819"
              stroke={s}
              strokeWidth={1.8}
            />
            <Path d="M9.5 12 L10.5 15.5 M13.5 12 L14.2 15.5" stroke={s} strokeWidth={1.4} strokeLinecap="round" />
          </>
        ) : id === 'maize' ? (
          <>
            <Ellipse cx={12} cy={11.5} rx={4} ry={7} fill={colors.turmeric} stroke={s} strokeWidth={1.8} />
            <Path d="M7 13 C7 17.5 9.5 20 12 20 C14.5 20 17 17.5 17 13" fill={colors.fieldGreen} stroke={s} strokeWidth={1.6} />
          </>
        ) : id === 'brinjal' ? (
          <>
            <Ellipse cx={12} cy={13.5} rx={5.2} ry={6.5} fill="#6F3C8A" stroke={s} strokeWidth={1.8} />
            <Path d="M8.5 8.5 L12 6 L15.5 8.5 L12 10 Z" fill={colors.palm} stroke={s} strokeWidth={1.5} strokeLinejoin="round" />
          </>
        ) : id === 'green_chilli' ? (
          <Path
            d="M15.5 6 C14 11.5 11.5 15.5 6.5 18 C8.5 18.5 13 17 16 12.5 C17.5 10 17.5 7 15.5 6 Z"
            fill={colors.palm}
            stroke={s}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        ) : (
          /* potato */
          <Ellipse cx={12} cy={12.5} rx={7} ry={5.2} transform="rotate(-12 12 12.5)" fill="#C99862" stroke={s} strokeWidth={1.8} />
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1.5,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default CommodityIcon;
