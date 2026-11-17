import { describe } from 'vitest'
import type { DataSourceFactory } from '@/data-source/DataSourceFactory'
import { describeCatalogueContract } from './catalogue.contract'
import { createSetUp } from './harness'
import { describeNotificationsContract } from './notifications.contract'
import { describeProfileCompletenessContract } from './profileCompleteness.contract'
import { describeSearchContract } from './search.contract'
import { describeSessionContract } from './session.contract'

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
    describeNotificationsContract(setUp)
    describeProfileCompletenessContract(setUp)
  })
}
