import { describe } from 'vitest'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { describeAccountsContract } from './accounts.contract'
import { describeCalendarContract } from './calendar.contract'
import { describeCancellationContract } from './cancellation.contract'
import { describeCatalogueContract } from './catalogue.contract'
import { createSetUp } from './harness'
import { describeLessonNotesContract } from './lessonNotes.contract'
import { describeLessonSeriesContract } from './lessonSeries.contract'
import { describeLessonsContract } from './lessons.contract'
import { describeNotificationsContract } from './notifications.contract'
import { describeProfileCompletenessContract } from './profileCompleteness.contract'
import { describeProfileContract } from './profile.contract'
import { describeRecordingContract } from './recording.contract'
import { describeRequestAnswersContract } from './requestAnswers.contract'
import { describeRequestLifecycleContract } from './requestLifecycle.contract'
import { describeRequestsContract } from './requests.contract'
import { describeRescheduleContract } from './reschedule.contract'
import { describeReviewsContract } from './reviews.contract'
import { describeSearchContract } from './search.contract'
import { describeSessionContract } from './session.contract'
import { describeTutorProfileManagementContract } from './tutorProfileManagement.contract'

/**
 * The behaviour every DataSource implementation must have. The local mock runs
 * it today; a future backend-backed implementation must pass the same suite.
 * Each area lives in its own `*.contract.ts` file.
 */
export function describeDataSourceContract(
  implementationName: string,
  createDataSource: DataSourceFactory,
) {
  const setUp = createSetUp(createDataSource)

  describe(`DataSource contract: ${implementationName}`, () => {
    describeCatalogueContract(setUp)
    describeSearchContract(setUp)
    describeSessionContract(setUp)
    describeAccountsContract(setUp)
    describeNotificationsContract(setUp)
    describeProfileCompletenessContract(setUp)
    describeTutorProfileManagementContract(setUp)
    describeProfileContract(setUp)
    describeCalendarContract(setUp)
    describeRequestsContract(setUp)
    describeRequestAnswersContract(setUp)
    describeRequestLifecycleContract(setUp)
    describeLessonsContract(setUp)
    describeLessonSeriesContract(setUp)
    describeCancellationContract(setUp)
    describeRescheduleContract(setUp)
    describeLessonNotesContract(setUp)
    describeRecordingContract(setUp)
    describeReviewsContract(setUp)
  })
}
