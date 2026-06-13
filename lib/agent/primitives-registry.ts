/**
 * Re-exports from the canonical registry location.
 * The authoritative file is lib/agent/nodes/primitives-registry.ts.
 */
export {
  PRIMITIVES_REGISTRY,
  getPrimitivesByRole,
  getPrimitiveByName,
  getRegistryForPrompt,
} from "@/lib/agent/nodes/primitives-registry";
export type { PrimitiveMetadata } from "@/lib/agent/nodes/primitives-registry";
