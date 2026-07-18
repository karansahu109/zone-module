// src/types/geo.ts

export type LngLat = [
  longitude: number,
  latitude: number,
];

export type GeoJSONPolygon = {
  type: "Polygon";
  coordinates: LngLat[][];
};

export type GeoJSONMultiPolygon = {
  type: "MultiPolygon";
  coordinates: LngLat[][][];
};

export type ZoneGeometry =
  | GeoJSONPolygon
  | GeoJSONMultiPolygon;

export type GeoJSONFeature<
  TGeometry,
  TProperties extends Record<string, unknown>,
> = {
  type: "Feature";
  id?: string | number;
  geometry: TGeometry;
  properties: TProperties;
};

export type GeoJSONFeatureCollection<
  TGeometry,
  TProperties extends Record<string, unknown>,
> = {
  type: "FeatureCollection";
  features: Array<
    GeoJSONFeature<TGeometry, TProperties>
  >;
};