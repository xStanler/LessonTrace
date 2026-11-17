import { describeDataSourceContract } from '@/data-source/contract/dataSourceContract'
import { createMockDataSource } from './createMockDataSource'

describeDataSourceContract('local mock', createMockDataSource)
