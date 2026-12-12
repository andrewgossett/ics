export const escapeHTML=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export const field=(label:string,key:string,value:unknown,type='text',extra='')=>`<label class="field">${escapeHTML(label)}<input name="${key}" type="${type}" value="${escapeHTML(value)}" ${extra}></label>`;
export const area=(label:string,key:string,value:unknown)=>`<label class="field">${escapeHTML(label)}<textarea name="${key}">${escapeHTML(value)}</textarea></label>`;
export const select=(label:string,key:string,value:string,options:[string,string][])=>`<label class="field">${escapeHTML(label)}<select name="${key}">${options.map(([v,l])=>`<option value="${escapeHTML(v)}" ${value===v?'selected':''}>${escapeHTML(l)}</option>`).join('')}</select></label>`;
export type Modal=(title:string,body:string,submit?:{label:string;action:(data:FormData)=>void|Promise<void>})=>void;
