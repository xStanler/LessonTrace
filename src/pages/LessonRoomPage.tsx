import { useState } from 'react'
import { Mic, MicOff, MonitorUp, PhoneOff, ScreenShare, Video, VideoOff } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { domainErrorMessages } from '@/app/domainErrorMessages'
import { formatLessonTime } from '@/app/format'
import { dashboardPathFor, paths } from '@/app/paths'
import { useSession } from '@/app/session'
import { RecordingWarning } from '@/components/RecordingWarning'
import { LogoMark } from '@/components/Logo'
import { buttonVariants } from '@/components/ui/button'
import type { LessonView } from '@/domain/lessons'
import type { User } from '@/domain/tutors'
import { useDataSourceQuery } from '@/app/useDataSourceQuery'
import { PageSkeleton } from '@/components/Skeleton'
import { cn } from '@/lib/utils'

/**
 * The lesson room behind "Join lesson": where the live lesson will happen.
 * Only the lesson's tutor and student can enter. Video and the whiteboard
 * are a preview of what's coming; the controls only toggle their own state.
 */
export function LessonRoomPage() {
  const { lessonId = '' } = useParams()
  const { user } = useSession()
  if (user === undefined) return null

  return (
    <div className="mx-auto max-w-360 px-4 py-6 sm:px-6">
      <h1 className="sr-only">Pokój lekcji</h1>
      {user === null ? (
        <div className="mx-auto mt-6 max-w-xl rounded-2xl border bg-card p-6 text-card-foreground">
          <p className="font-heading text-2xl font-semibold" aria-hidden>
            Pokój lekcji
          </p>
          <p className="mt-2">Zaloguj się, aby dołączyć do lekcji.</p>
          <Link to={paths.logIn} className={`${buttonVariants()} mt-4`}>
            Zaloguj się
          </Link>
        </div>
      ) : (
        <Room lessonId={lessonId} user={user} />
      )}
    </div>
  )
}

function Room({ lessonId, user }: { lessonId: string; user: User }) {
  const room = useDataSourceQuery((ds) => ds.enterLessonRoom(lessonId), [lessonId, user.id])

  if (room.status === 'loading') return <PageSkeleton />
  if (room.status === 'refused') {
    return (
      <div className="mx-auto mt-6 max-w-xl rounded-2xl border bg-card p-6 text-card-foreground">
        <p className="font-heading text-2xl font-semibold">Pokój lekcji</p>
        <p role="alert" className="mt-2">
          {domainErrorMessages[room.code]}
        </p>
        <Link to={dashboardPathFor(user)} className={`${buttonVariants({ variant: 'outline' })} mt-4`}>
          Wróć do panelu
        </Link>
      </div>
    )
  }
  return <LiveRoom lesson={room.value} user={user} />
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function LiveRoom({ lesson, user }: { lesson: LessonView; user: User }) {
  const [micOn, setMicOn] = useState(false)
  const [cameraOn, setCameraOn] = useState(true)
  const isTutor = lesson.tutorId === user.id

  return (
    <div className="grid gap-4">
      <section
        aria-label="Lekcja"
        className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card px-5 py-4 text-card-foreground"
      >
        <LogoMark />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {`${lesson.subject.name} · ${lesson.level.name}`}
            <span className="font-normal text-muted-foreground">
              {` — ${isTutor ? 'Uczeń' : 'Korepetytor'}: `}
            </span>
            {isTutor ? lesson.studentName : lesson.tutorName}
          </p>
          <p className="text-sm text-muted-foreground">{formatLessonTime(lesson.start, lesson.length)}</p>
        </div>
        {lesson.recorded ? (
          <span className="inline-flex h-9 items-center gap-2 rounded-full bg-destructive-soft px-4 text-sm font-semibold text-destructive">
            <span aria-hidden className="size-1.5 rounded-full bg-current" />
            Nagrywanie
          </span>
        ) : (
          <span className="inline-flex h-9 items-center gap-2 rounded-full bg-muted px-4 text-sm font-medium text-muted-foreground">
            <VideoOff className="size-4" aria-hidden />
            Bez nagrywania
          </span>
        )}
      </section>

      {!lesson.recorded && <RecordingWarning />}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <section
          aria-label="Tablica"
          className="grid gap-3 rounded-2xl bg-video p-4 sm:p-5"
        >
          <span className="inline-flex items-center gap-2 justify-self-start rounded-full bg-white/10 px-3 py-1 text-[13px] text-white">
            <ScreenShare className="size-3.5" aria-hidden />
            {`${lesson.tutorName.split(' ')[0] ?? lesson.tutorName} udostępnia ekran`}
          </span>
          <Whiteboard />
          <p className="text-center text-xs text-white/60">
            Podgląd: wideo i tablica pojawią się w kolejnej wersji LessonTrace.
          </p>
        </section>

        <div className="grid content-start gap-3 max-lg:grid-cols-2">
          <ParticipantTile name={lesson.tutorName} label={lesson.tutorName} speaking />
          <ParticipantTile
            name={lesson.studentName}
            label={isTutor ? lesson.studentName : `Ty${micOn ? '' : ' · wyciszony'}`}
            muted={!isTutor && !micOn}
            cameraOff={!isTutor && !cameraOn}
          />
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          aria-pressed={micOn}
          onClick={() => {
            setMicOn((on) => !on)
          }}
          className={cn(
            buttonVariants({ variant: 'outline', size: 'lg' }),
            !micOn && 'border-destructive/40 bg-destructive-soft text-destructive hover:bg-destructive-soft',
          )}
        >
          {micOn ? <Mic data-icon="inline-start" aria-hidden /> : <MicOff data-icon="inline-start" aria-hidden />}
          {micOn ? 'Wycisz mikrofon' : 'Włącz mikrofon'}
        </button>
        <button
          type="button"
          aria-pressed={cameraOn}
          onClick={() => {
            setCameraOn((on) => !on)
          }}
          className={buttonVariants({ variant: 'outline', size: 'lg' })}
        >
          {cameraOn ? <Video data-icon="inline-start" aria-hidden /> : <VideoOff data-icon="inline-start" aria-hidden />}
          Kamera
        </button>
        <button type="button" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
          <MonitorUp data-icon="inline-start" aria-hidden />
          Udostępnij ekran
        </button>
        <Link to={dashboardPathFor(user)} className={buttonVariants({ variant: 'destructive', size: 'lg' })}>
          <PhoneOff data-icon="inline-start" aria-hidden />
          Wróć do panelu
        </Link>
      </div>
    </div>
  )
}

function ParticipantTile({
  name,
  label,
  speaking,
  muted,
  cameraOff,
}: {
  name: string
  label: string
  speaking?: boolean
  muted?: boolean
  cameraOff?: boolean
}) {
  return (
    <div
      className={cn(
        'relative flex aspect-4/3 items-center justify-center rounded-2xl bg-[#2A3242]',
        // The one speaking gets a ring of light ink; yellow stays for what the AI makes.
        speaking && 'outline-3 -outline-offset-3 outline-[#8EA7F6]',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex size-18 items-center justify-center rounded-full font-heading text-[27px] font-semibold',
          cameraOff ? 'bg-white/10 text-white/70' : 'bg-secondary text-secondary-foreground',
        )}
      >
        {initials(name)}
      </span>
      <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-lg bg-black/70 px-2 py-0.5 text-[13px] text-white">
        {muted ? <MicOff className="size-3.5" aria-hidden /> : <Mic className="size-3.5" aria-hidden />}
        {label}
      </span>
    </div>
  )
}

/** The tutor's whiteboard, in their handwriting: a parabola and its vertex form. */
function Whiteboard() {
  return (
    <div className="flex min-h-80 flex-wrap items-center justify-center gap-x-8 gap-y-4 rounded-xl bg-[#FBFAF6] p-6 text-[#18202E] sm:p-8">
      <svg
        role="img"
        aria-label="Wykres paraboli f(x) = 2(x − 3)² + 1 z zaznaczonym wierzchołkiem (3, 1)"
        viewBox="0 0 320 240"
        className="h-auto w-[min(100%,420px)]"
      >
        <path d="M20 200H300M60 20V220" stroke="#8A90A0" strokeWidth="1.5" />
        <path d="M80 30Q150 360 220 30" stroke="#2B4BB0" strokeWidth="3" fill="none" />
        <path d="M150 195V60" stroke="#B42318" strokeWidth="1.5" strokeDasharray="5 5" />
        <circle cx="150" cy="195" r="5" fill="#B42318" />
        <text x="160" y="190" fontFamily="Caveat, cursive" fontSize="20" fill="#B42318">
          W(3, 1)
        </text>
        <text x="232" y="44" fontFamily="Caveat, cursive" fontSize="20" fill="#2B4BB0">
          f(x)
        </text>
      </svg>
      <div className="grid gap-1.5 font-hand text-[26px] leading-tight lg:text-[30px]">
        <span>f(x) = 2x² − 12x + 19</span>
        <span>
          p = −b / 2a = 12 / 4 = <span className="text-[#B42318]">3</span>
        </span>
        <span>
          q = f(3) = 18 − 36 + 19 = <span className="text-[#B42318]">1</span>
        </span>
        <span className="justify-self-start rounded-md bg-[#DCE4FA] px-2.5">f(x) = 2(x − 3)² + 1</span>
      </div>
    </div>
  )
}
