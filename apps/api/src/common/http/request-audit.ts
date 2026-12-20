export abstract class RequestAudit {
  abstract failure(action: string, status: number): Promise<void>;
}
