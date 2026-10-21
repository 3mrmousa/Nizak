export default class AppError extends Error {
  statusCode: number;
  status: string;
  error?: any[];

  constructor(message: string, statusCode: number, error?: any[]) {
    super(message);
    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith("4") ? "fail" : "error";
    this.error = error || [];
  }
}
