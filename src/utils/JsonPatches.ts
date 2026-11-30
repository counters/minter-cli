export class JsonPatches {
  printPropertyNames(obj: unknown, prefix = ''): void {
    this.propertyNames(obj, prefix).forEach((propertyName) => {
      console.info(propertyName);
    });
  }

  propertyNames(obj: unknown, prefix = ''): string[] {
    if (typeof obj !== 'object' || obj === null) {
      return [];
    }
    const source = obj as Record<string, unknown>;
    const result: string[] = [];
    for (const key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        const fullPath = prefix ? `${prefix}.${key}` : key;
        result.push(fullPath);
        const value = source[key];
        if (typeof value === 'object' && value !== null) {
          result.push(...this.propertyNames(value, fullPath));
        }
      }
    }
    return result;
  }
}
