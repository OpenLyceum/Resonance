/**
 * Utility class to prevent circular updates when synchronizing values between
 * properties that need to stay in sync (e.g., bidirectional bindings).
 *
 * Usage:
 * ```ts
 * const guard = new CircularUpdateGuard();
 *
 * propertyA.link(value => {
 *   guard.run(() => {
 *     propertyB.value = transform(value);
 *   });
 * });
 *
 * propertyB.link(value => {
 *   guard.run(() => {
 *     propertyA.value = inverseTransform(value);
 *   });
 * });
 * ```
 */
export class CircularUpdateGuard {
  private updating = false;

  /**
   * Returns true if currently inside a guarded callback.
   */
  public get isUpdating(): boolean {
    return this.updating;
  }

  /**
   * Executes the callback only if not already inside another guarded call.
   * @param callback - The function to execute
   * @returns true if the callback was executed, false if skipped due to reentrant call
   */
  public run(callback: () => void): boolean {
    if (this.updating) {
      return false;
    }
    this.updating = true;
    try {
      callback();
      return true;
    } finally {
      this.updating = false;
    }
  }
}
