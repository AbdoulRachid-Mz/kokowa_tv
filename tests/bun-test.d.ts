declare module "bun:test" {
  export const describe: {
    (name: string, fn: () => void | Promise<void>): void;
    skipIf(condition: boolean): (name: string, fn: () => void | Promise<void>) => void;
  };
  export function it(name: string, fn: () => any | Promise<any>): void;
  export function test(name: string, fn: () => any | Promise<any>): void;
  export function expect(actual: any): any;
  export function beforeAll(fn: () => void | Promise<void>): void;
  export function afterAll(fn: () => void | Promise<void>): void;
  export function beforeEach(fn: () => void | Promise<void>): void;
  export function afterEach(fn: () => void | Promise<void>): void;
  export function setDefaultTimeout(milliseconds: number): void;
  export const mock: {
    module(path: string, factory: () => Record<string, unknown>): void;
  };
}
