export class AppError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode = 400,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}
