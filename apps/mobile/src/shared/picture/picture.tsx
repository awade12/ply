// The sign-in goes along only with pictures that this Ply keeps, never with an address from the text.
// A picture that isn't sent yet is shown from the phone.
import { Image } from 'expo-image'
import { styled } from 'nativewind'
import { useWork } from '../data/work.tsx'

const Photo = styled(Image, { className: 'style' })

const onPhone = 'file:'

export const isOnPhone = (path: unknown): path is string =>
  typeof path === 'string' && path.startsWith(onPhone)

type PictureProps = { path: string; label: string; ratio?: number; className: string }

export function Picture({ path, label, ratio, className }: PictureProps) {
  const { session } = useWork()
  return (
    <Photo
      source={
        isOnPhone(path)
          ? path
          : {
              uri: `${session.address}${path}`,
              headers: { authorization: `Bearer ${session.token}` },
            }
      }
      accessibilityLabel={label || 'Picture'}
      contentFit="cover"
      transition={150}
      style={ratio ? { aspectRatio: ratio } : undefined}
      className={className}
    />
  )
}
