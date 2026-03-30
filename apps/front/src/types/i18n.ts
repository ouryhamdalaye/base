import type { TFunction } from 'i18next'
import type Resources from '@/i18n/@types/resources'

type ResourceNamespace = Extract<keyof Resources, string>

/** Translation function type for a given namespace */
export type TFunctionTypeByNS<NS extends ResourceNamespace> = TFunction<
  NS,
  undefined
>

/** Translation function for all namespaces */
export type TFunctionTypeAllNS = TFunction<ResourceNamespace, undefined>

/** Keys of a given namespace (dot-notation) */
export type TFunctionKeyByNS<NS extends ResourceNamespace> =
  keyof Resources[NS] & string

/** All keys across namespaces */
export type TFunctionKeyAllNS = {
  [NS in ResourceNamespace]: keyof Resources[NS] & string
}[ResourceNamespace]
