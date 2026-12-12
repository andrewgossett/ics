import {iapItems,type IAPItem,compareIAPItems} from './iap-model';
import {packetItems} from './workbook-model';
import type {Plan} from './model';
export interface PacketListItem extends IAPItem {missing?:boolean}
export function packetList(p:Plan):PacketListItem[]{const existing=iapItems(p);return [...existing,...packetItems.filter(([kind])=>!existing.some(i=>i.kind===kind)).map(([kind,title])=>({id:'missing:'+kind,kind,label:(/^\d/.test(kind)?'ICS-'+kind+' · ':'')+title,defaultInclude:false,missing:true}))].sort(compareIAPItems);}
