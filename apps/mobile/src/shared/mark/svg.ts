import { styled } from 'nativewind'
import Svg, { Circle, Path, Rect } from 'react-native-svg'

export const Drawing = styled(Svg, {
  className: { target: 'style', nativeStyleMapping: { color: 'color' } },
})

const paint = {
  className: { target: false, nativeStyleMapping: { fill: 'fill', stroke: 'stroke' } },
} as const

export const Shape = styled(Path, paint)
export const Dot = styled(Circle, paint)
export const Box = styled(Rect, paint)
