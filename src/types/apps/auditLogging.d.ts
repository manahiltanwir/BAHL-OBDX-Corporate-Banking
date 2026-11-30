export interface IAuditLogging {
  id?: string
  userName: string
  userId: string
  partyId: string
  status?: string
  httpMethod?: string
  userIpAddress?: string
  location?: string
  sessionId?: string
  referenceNo?: string
  activity?: string
  action?: string
  requestUrl?: string
  createdBy?: string
  requestHeaders?: string
  queryParameters?: string
  lastUpdatedBy?: string
  requestPayload?: string
  responseHeaders?: string
  responsePayload?: string
  creationDateFrom?: Date | any
  lastUpdatedDate?: Date | any
  creationDateTo?: Date | any
  creationDate?: Date | any
}


export interface AuditLoggingApi extends IAuditLogging {
  id: string
  createdAt: Date
  updatedAt: Date
}

export interface AuditLoggingForm extends IAuditLogging {}

export type AuditLoggingKeys = keyof AuditLoggingForm
