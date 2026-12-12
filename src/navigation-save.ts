/** Serialize navigation behind an explicit durable save. Ignore repeat clicks while saving. */
export class NavigationSave {
 private busy=false;
 async run(save:()=>Promise<void>,move:()=>void){
  if(this.busy)return;
  this.busy=true;
  try{await save();move();}finally{this.busy=false;}
 }
}
