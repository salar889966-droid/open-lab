export type TalentSignal = {skills:string[]; experienceYears:number; hourlyRate:number; available:boolean; portfolioCount:number};
export type ProjectNeed = {skills:string[]; maxHourlyRate?:number; minExperienceYears?:number};
/** Explainable baseline score; production scoring must be validated and never be the sole rejection basis. */
export function scoreTalent(need:ProjectNeed,talent:TalentSignal){
 const required=new Set(need.skills.map(x=>x.toLowerCase()));
 const present=new Set(talent.skills.map(x=>x.toLowerCase()));
 const skillFit=required.size? [...required].filter(x=>present.has(x)).length/required.size:0.5;
 const rateFit=need.maxHourlyRate?Math.max(0,Math.min(1,need.maxHourlyRate/talent.hourlyRate)):0.75;
 const experienceFit=need.minExperienceYears?Math.min(1,talent.experienceYears/need.minExperienceYears):0.75;
 const availabilityFit=talent.available?1:0.25;
 const portfolioFit=Math.min(1,talent.portfolioCount/5);
 const score=Math.round((skillFit*.5+rateFit*.15+experienceFit*.15+availabilityFit*.15+portfolioFit*.05)*100);
 return {score,signals:{skillFit:Math.round(skillFit*100),rateFit:Math.round(rateFit*100),experienceFit:Math.round(experienceFit*100),availabilityFit:availabilityFit*100,portfolioFit:Math.round(portfolioFit*100)}};
}
