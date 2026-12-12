/** Standalone page numbers default to 1; packet assembly supplies its actual starting page. */
export function planPageNumbers(rowCount:number,startValue='1'):number[]{const first=Number(startValue.split(',')[0].trim()),start=Number.isSafeInteger(first)&&first>0?first:1;return Array.from({length:Math.max(1,Math.ceil(rowCount/8))},(_,i)=>start+i);}
