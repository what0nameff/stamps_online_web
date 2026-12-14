declare module "d3-geo" {
  export interface GeoProjection {
    (point: [number, number]): [number, number] | null
    center(value: [number, number]): GeoProjection
    scale(value: number): GeoProjection
    translate(value: [number, number]): GeoProjection
    fitExtent(
      extent: [[number, number], [number, number]],
      object: unknown,
    ): GeoProjection
  }
  export function geoMercator(): GeoProjection
  export function geoNaturalEarth1(): GeoProjection
  export function geoGraticule10(): unknown
  export function geoPath(projection: GeoProjection): (feature: unknown) => string | null
}

declare module "topojson-client" {
  export function feature(
    topology: unknown,
    object: unknown,
  ): { features: Array<{ id?: string | number; geometry: unknown }> }
}
