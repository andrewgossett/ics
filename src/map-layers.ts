export const mapLayers={
 street:{label:'Street · OpenStreetMap',credit:'© OpenStreetMap contributors',url:'https://www.openstreetmap.org/copyright',maxZoom:19,tile:(z:number,x:number,y:number)=>`https://tile.openstreetmap.org/${z}/${x}/${y}.png`},
 topo:{label:'Topographic · USGS (US)',credit:'USGS The National Map · Topographic',url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer',maxZoom:19,tile:(z:number,x:number,y:number)=>`https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/${z}/${y}/${x}`},
 imagery:{label:'Aerial imagery · USGS / USDA (US)',credit:'USDA / USGS The National Map · Imagery',url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer',maxZoom:16,tile:(z:number,x:number,y:number)=>`https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${z}/${y}/${x}`},
 grid:{label:'Coordinate grid · offline',credit:'Coordinate grid · no base map',url:'',maxZoom:19,tile:()=>''}
};
export type MapLayer=keyof typeof mapLayers;
