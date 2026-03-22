export class SmartCodeAgentError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "SmartCodeAgentError";
  }
}

export class ProviderError extends SmartCodeAgentError {
  constructor(
    public readonly providerName: string,
    cause: unknown,
  ) {
    const msg =
      cause instanceof Error ? cause.message : String(cause);
    super(`Provider '${providerName}' error: ${msg}`, { cause });
    this.name = "ProviderError";
  }
}

export class ConfigError extends SmartCodeAgentError {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export class ModelNotFoundError extends SmartCodeAgentError {
  constructor(model: string, provider?: string) {
    const where = provider ? ` in provider '${provider}'` : "";
    super(`Model '${model}' not found${where}`);
    this.name = "ModelNotFoundError";
  }
}
