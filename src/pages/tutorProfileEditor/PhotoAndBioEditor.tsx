import { useId, useState } from 'react'
import { useDataSource } from '@/app/dataSourceContext'
import { useDomainAction } from '@/app/useDomainAction'
import { FormError } from '@/components/FormError'
import { Button, buttonVariants } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { UserAvatar } from '@/components/UserAvatar'
import type { OwnTutorProfile } from '@/domain/tutorProfileManagement'
import { fieldLabelClassName, readFileAsDataUrl } from './editorKit'
import { EditorSection } from './EditorSection'

/** The tutor's photo and bio. */
export function PhotoAndBioEditor({
  profile,
  onChanged,
}: {
  profile: OwnTutorProfile
  onChanged: () => void
}) {
  const dataSource = useDataSource()
  const photo = useDomainAction()
  const bio = useDomainAction()
  const [draftBio, setDraftBio] = useState(profile.bio)
  const [bioSaved, setBioSaved] = useState(false)
  const photoInputId = useId()
  const bioId = useId()

  async function setPhoto(photoUrl: string | null) {
    const done = await photo.run(() => dataSource.updateTutorProfileDetails({ photoUrl }))
    if (done) onChanged()
  }

  async function saveBio() {
    setBioSaved(false)
    const done = await bio.run(() => dataSource.updateTutorProfileDetails({ bio: draftBio }))
    if (done) {
      setBioSaved(true)
      onChanged()
    }
  }

  return (
    <EditorSection
      title="Zdjęcie i opis"
      description="Zdjęcie i kilka zdań o sobie pomagają uczniom wybrać korepetytora."
    >
      <div className="flex flex-wrap items-center gap-4">
        <UserAvatar
          user={profile}
          className="size-20 text-2xl"
        />
        <div className="flex flex-wrap gap-2">
          <input
            id={photoInputId}
            type="file"
            accept="image/*"
            className="peer sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void readFileAsDataUrl(file).then(setPhoto)
            }}
          />
          <label
            htmlFor={photoInputId}
            className={`${buttonVariants({ variant: 'outline' })} cursor-pointer peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50`}
          >
            Wybierz zdjęcie
          </label>
          {profile.photoUrl && (
            <Button
              variant="ghost"
              disabled={photo.pending}
              onClick={() => {
                void setPhoto(null)
              }}
            >
              Usuń zdjęcie
            </Button>
          )}
        </div>
      </div>
      <div className="mt-2">
        <FormError code={photo.error} />
      </div>

      <div className="mt-6 grid gap-2">
        <label htmlFor={bioId} className={fieldLabelClassName}>
          Opis
        </label>
        <Textarea
          id={bioId}
          rows={5}
          value={draftBio}
          placeholder="Napisz, czego i jak uczysz, jakie masz doświadczenie…"
          onChange={(event) => {
            setDraftBio(event.target.value)
            setBioSaved(false)
          }}
        />
        <FormError code={bio.error} />
        <div className="flex items-center gap-3">
          <Button
            disabled={bio.pending}
            onClick={() => {
              void saveBio()
            }}
          >
            Zapisz opis
          </Button>
          <span role="status" className="text-sm text-muted-foreground">
            {bioSaved && 'Zapisano.'}
          </span>
        </div>
      </div>
    </EditorSection>
  )
}
