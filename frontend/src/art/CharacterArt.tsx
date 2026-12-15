import { useEffect, useId } from 'react'
import type { OutfitId } from '../api'
import { useLanguage } from '../i18n'
import { outfitArt, storyArt } from '../expansion'
import { dressedReactions, getRoomActions, stride, lifePoses, roomPoseImage, type RoomAction } from '../roomActions'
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
  carryingBook?: boolean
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
  carryingBook,
}: CharacterArtProps) {
  const id = useId()
  const { copy } = useLanguage()
  const classes = `hutao-art ${className}`
  const inRoom = walking !== undefined
  useEffect(() => {
    if (!inRoom || warmedOutfits.has(outfit)) return
    warmedOutfits.add(outfit)
    const urls = [...stride.map(frame => roomPoseImage(outfit, frame)),
      ...(['sit', 'lie', 'sip'] as const).map(frame => roomPoseImage(outfit, frame)),
      ...getRoomActions(outfit, 'en').map(entry => entry.src)]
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
  if (walking) return <svg viewBox="0 0 320 350" role="img" aria-label={copy.characterName} className={classes} data-pose="walk">
    <g className="stride">
      {stride.map((name, i) => <image key={name} className="stride-frame" style={{ animationDelay: '-' + (6 - i) * 110 + 'ms' }}
        href={roomPoseImage(outfit, name)} width="320" height="320" y="8" />)}
      {carryingBook && <g transform="translate(222 190) rotate(12)" stroke="#543039" strokeWidth="3">
        <rect width="58" height="46" rx="5" fill="#f8ddb6"/><rect width="55" height="40" rx="4" y="-3" fill="#547379"/>
        <path d="M8 -2V36 M22 7H43" stroke="#ffe3ab"/><circle cx="0" cy="29" r="8" fill="#ffecdd"/>
      </g>}
    </g>
  </svg>
  const illustratedPose = action ?? reaction
  if (illustratedPose) {
    const sprite = illustratedPose === 'swing' ? 'sit' :
      illustratedPose === 'glance' ? 'window' : illustratedPose === 'rise' ? 'wake' :
      illustratedPose === 'tiptoe' || illustratedPose === 'reach' ? 'welcome' :
      illustratedPose === 'water' ? 'window' : illustratedPose
    return <svg viewBox="0 0 320 350" role="img" aria-label={copy.characterName} className={classes} data-pose={illustratedPose}>
      <ellipse cx="160" cy="325" rx="51" ry="7" fill="#50303a" opacity=".18" />
      {illustratedPose === 'swing' ? <>
        <defs>
          <clipPath id={id + '-torso'}><rect width={320} height={264}/></clipPath>
          <clipPath id={id + '-shoes'}><rect width={320} y={260} height={69}/></clipPath>
        </defs>
        <image href={roomPoseImage(outfit, sprite)} y="8" width="320" height="320" clipPath={'url(#' + id + '-torso)'}/>
        <g className="swing-legs">
          <image href={roomPoseImage(outfit, sprite)} y="8" width="320" height="320" clipPath={'url(#' + id + '-shoes)'}/>
        </g>
      </> : <image className="hutao-action-sprite" href={roomPoseImage(outfit, sprite)} x="0" y="8" width="320" height="320" />}
      {illustratedPose === 'water' && <g transform="translate(131 179) scale(-.93 .93) rotate(13)">
        <g stroke="#49343e" strokeWidth="4" strokeLinejoin="round">
          <path d="M10 4C-12-21-27 15 8 26" fill="none"/>
          <path d="M3 0H50L48 14L82-11L89-2L48 35H1Z" fill="#72b8ae"/>
          <path d="M74-13L89 3L93-20Z" fill="#ffd27d"/>
        </g>
        <g className="water-drops" fill="#9ee0ff" stroke="#4488b2" strokeWidth="1.6">
          <path d="M99-5q-10 14 1 14t-1-14M109 8q-10 14 1 14t-1-14M122-4q-10 14 1 14t-1-14"/>
        </g>
      </g>}
      {illustratedPose === 'sip' && <path className="cup-steam" d="M153 178q-10-12 0-22t0-22m13 41q9-10 0-22" fill="none" stroke="#fff6df" strokeWidth="4" strokeLinecap="round"/>}
      {!['sit', 'sip', 'water', 'glance', 'swing', 'tiptoe', 'reach', 'rise'].includes(illustratedPose) &&
        <PoseAccents outfit={outfit} pose={illustratedPose === 'lie' ? 'doze' : illustratedPose}/>}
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
