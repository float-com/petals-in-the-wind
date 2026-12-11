import { useEffect, useId } from 'react'
import type { OutfitId } from '../api'
import { useLanguage } from '../i18n'
import { outfitArt, storyArt } from '../expansion'
import { dressedReactions, getRoomActions, lifePoses, roomPoseImage, type RoomAction } from '../roomActions'
import { characterClip } from './portraitClip'
import { reactionClips } from './reactionClips'
import './character-art.css'

export const backgrounds = {
  hall: '/art/rooms/hall.webp',
  cyber: '/art/rooms/cyber.webp',
  greenhouse: '/art/rooms/greenhouse.webp',
}

export type CharacterPose = 'idle' | 'wave' | 'heart' | 'shy' | 'sleep'

const posePortraits = {
  idle: { src: storyArt.default, clip: characterClip },
  wave: { src: '/assets/hutao/hutao-wave.png', clip: reactionClips.wave },
  heart: { src: '/assets/hutao/hutao-heart.png', clip: reactionClips.heart },
  shy: { src: storyArt.shy, clip: reactionClips.shy },
  sleep: { src: storyArt.sleep, clip: reactionClips.sleep },
}

let requestedPoses = false

export function preloadCharacterPoses() {
  if (requestedPoses) return
  requestedPoses = true
  for (const pose of ['wave', 'heart', 'shy', 'sleep'] as const) {
    const image = new Image()
    image.fetchPriority = 'low'
    image.src = posePortraits[pose].src
    void image.decode().catch(() => {})
  }
}

interface CharacterArtProps {
  outfit?: OutfitId
  jumping?: boolean
  className?: string
  pose?: CharacterPose
  action?: RoomAction
  walking?: boolean
}

function PoseAccents({ outfit, pose }: { outfit: OutfitId; pose: RoomAction }) {
  if (pose === 'sleep' || pose === 'doze') return <g className="pose-drift" fill="#ffedc8" stroke="#70566c" strokeWidth="1.8" strokeLinejoin="round" paintOrder="stroke" aria-hidden="true">
    <path d="m232 116 12-3-8 13 12-3v4l-18 4 1-4 8-12-7 2z M250 94l10-2-6 9 8-2 1 3-13 3v-3l6-8-6 2z" />
  </g>
  if (pose === 'sweep' || pose === 'bow' || pose === 'cocoa' || ['wake', 'read', 'write', 'window'].includes(pose)) return null
  const stamp = outfit === 'pajamas' || outfit === 'default' || outfit === 'jade' || outfit === 'patisserie'
    ? <path d="M0 0C-8-1-10-8-6-11c2-1 5 0 6 3 2-4 5-5 7-3C11-7 5-2 0 0Z" fill="#f2a39e" stroke="#a25e68" strokeWidth="1"/>
    : outfit === 'techwear' || outfit === 'reindeer'
      ? <path d="M0-7V7m-6-10 12 6m-12 0 12-6M-2-6l2 2 2-2m-4 12 2-2 2 2" fill="none" stroke="#f9fcff" strokeWidth="2.2" strokeLinecap="round"/>
      : <path d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z" fill="#ffe4a3" stroke="#b48664" strokeWidth="1"/>
  return <g className="pose-drift" aria-hidden="true">
    <g transform="translate(48 134) rotate(-28)">{stamp}</g>
    <g transform="translate(267 89) rotate(23) scale(.8)">{stamp}</g>
    <g transform="translate(276 162) rotate(-18) scale(.57)">{stamp}</g>
  </g>
}

const warmedOutfits = new Set<OutfitId>()

export function CharacterArt({
  outfit = 'default',
  jumping = false,
  className = '',
  pose = 'idle',
  action,
  walking,
}: CharacterArtProps) {
  const id = useId()
  const { copy } = useLanguage()
  const classes = `hutao-art ${className}`
  const inRoom = walking !== undefined
  useEffect(() => {
    if (!inRoom || warmedOutfits.has(outfit)) return
    warmedOutfits.add(outfit)
    const urls = [roomPoseImage(outfit, 'walk'), roomPoseImage(outfit, 'walk-pass'), ...getRoomActions(outfit, 'en').map(entry => entry.src)]
    if (outfit !== 'default' && dressedReactions[outfit].sleep) urls.push(roomPoseImage(outfit, 'sleep'))
    urls.push(...lifePoses.map(pose => roomPoseImage(outfit, pose)))
    for (const url of urls) {
      const image = new Image()
      image.fetchPriority = 'low'
      image.src = url
    }
  }, [outfit, inRoom])

  const reaction = outfit !== 'default' && pose !== 'idle'
    ? dressedReactions[outfit][pose] : undefined
  const illustratedPose = walking ? 'walk' : action ?? reaction
  if (illustratedPose) {
    return <svg viewBox="0 0 320 350" role="img" aria-label={copy.characterName} className={classes} data-pose={illustratedPose}>
      <ellipse cx="160" cy="325" rx="51" ry="7" fill="#50303a" opacity=".18" />
      <image className="hutao-action-sprite" href={roomPoseImage(outfit, illustratedPose)} x="0" y="8" width="320" height="320" />
      {walking && <image className="hutao-passing-step" href={roomPoseImage(outfit, 'walk-pass')} x="0" y="8" width="320" height="320" />}
      {illustratedPose !== 'walk' && <PoseAccents outfit={outfit} pose={illustratedPose}/>}
    </svg>
  }
  if (outfit !== 'default') {
    return <svg viewBox="0 0 320 350" role="img" aria-label={copy.characterName} className={classes}>
      <ellipse cx="158" cy="325" rx="57" ry="9" fill="#52303a" opacity=".22" />
      <image href={outfitArt[outfit]} width={320} height={350} className={jumping ? 'hutao-art__jump' : undefined} />
      {pose === 'sleep' && <PoseAccents outfit={outfit} pose="sleep"/>}
    </svg>
  }
  const portrait = posePortraits[pose]
  const blink = pose === 'idle' || pose === 'wave'

  return (
    <svg viewBox="0 0 320 350" role="img" aria-label={copy.characterName} className={classes}>
      <defs>
        <clipPath id={`${id}-portrait`} clipPathUnits="userSpaceOnUse">
          <path d={portrait.clip} clipRule="evenodd" />
        </clipPath>
        {blink && <linearGradient id={`${id}-eyelids`} x2="0" y2="1">
          <stop stopColor="#ffe1d0" />
          <stop offset="1" stopColor="#fff0df" />
        </linearGradient>}
      </defs>
      <ellipse cx="158" cy="325" rx="57" ry="9" fill="#52303a" opacity=".22" />
      <g className={jumping ? 'hutao-art__jump' : undefined}>
        <g transform="translate(1 16) scale(.198)" clipPath={`url(#${id}-portrait)`}>
          <image href={portrait.src} width={1600} height={1600} />
          {blink && <g className="hutao-art__portrait-eyelids">
            <path d="M575 659c24-45 58-62 95-61 36-1 63 12 70 27l3 38c0 37-29 65-69 65-41 1-71-24-99-69Zm257-30c22-38 54-54 87-53 26 0 46 10 60 30-6 25-16 52-34 71-23 31-68 37-92 3-11-15-17-32-21-51Z" fill={`url(#${id}-eyelids)`} />
            <path d="M599 654q52 44 108 10m154-28q51 33 96-8m-358 26-12-10m370-16 9-12" fill="none" stroke="#662e29" strokeWidth="10" strokeLinecap="round" />
          </g>}
        </g>
      </g>
    </svg>
  )
}
