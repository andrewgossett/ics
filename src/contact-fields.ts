export interface ContactParts {phone:string;email:string;callSign:string;other:string}
export function splitContactMethods(value:string):ContactParts{
 const result:ContactParts={phone:'',email:'',callSign:'',other:''},other:string[]=[];
 for(const line of value.split('\n')){const match=line.match(/^(Phone|Email|Radio call sign):\s*(.*)$/i);const key=match&&({'phone':'phone','email':'email','radio call sign':'callSign'} as const)[match[1].toLowerCase() as 'phone'];if(match&&key&&!result[key])result[key]=match[2];else if(line.trim())other.push(line);}
 result.other=other.join('\n');return result;
}
export function joinContactMethods(c:ContactParts){return [c.phone.trim()&&'Phone: '+c.phone.trim(),c.email.trim()&&'Email: '+c.email.trim(),c.callSign.trim()&&'Radio call sign: '+c.callSign.trim(),c.other.trim()].filter(Boolean).join('\n');}
/** NANPA NXX syntax checks, not verification of assignment or reachability. */
export function phoneReview(phone:string){
 if(!phone.trim())return '';
 const base=phone.trim().replace(/\s*(?:ext\.?|x|#)\s*\d+$/i,'');
 if(!/^\+?[\d\s().-]+$/.test(base))return 'Review phone: enter one number, with an optional extension.';
 let digits=base.replace(/\D/g,'');
 if(base.startsWith('+')&&!digits.startsWith('1'))return digits.length>=8&&digits.length<=15?'International number: verify the country and area code.':'Review international number: include +country code and the full number.';
 if(digits.length===11&&digits.startsWith('1'))digits=digits.slice(1);
 if(digits.length!==10)return 'Review phone: include the three-digit area code and seven-digit number.';
 if(!/^[2-9]\d{2}/.test(digits)||digits.slice(1,3)==='11')return 'Review phone: invalid North American area-code format.';
 if(!/^[2-9]\d{2}/.test(digits.slice(3))||digits.slice(4,6)==='11')return 'Review phone: invalid exchange prefix.';
 return '';
}
export function contactReviews(name:string,methods:string){const parts=splitContactMethods(methods);return [name.trim()&&!/^[^,]+,\s*\S/.test(name)?'Review name: use Last, First for sorting, or retain the name as entered.':'',!methods.trim()?'Add at least one contact method. Phone is the default; email or radio is also accepted.':'',phoneReview(parts.phone),parts.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parts.email)?'Review email address format.':''].filter(Boolean);}
