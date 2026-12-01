// GitHub does not offer a public REST endpoint for the Trending ranking.
// Read the actual daily list from the public HTML; return only validated repo names.
function parseTrending(html){
 const repositories=[];
 const articles=html.matchAll(/<article\b[^>]*class=["'][^"']*\bBox-row\b[^"']*["'][^>]*>([\s\S]*?)<\/article>/gi);
 for(const article of articles){
  const heading=article[1].match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
  const link=heading&&heading[1].match(/<a\b[^>]*href=["']\/([A-Za-z0-9-]+\/[A-Za-z0-9_.-]+)["']/i);
  if(link&&!repositories.includes(link[1]))repositories.push(link[1]);
  if(repositories.length>=5)break;
 }
 return repositories;
}
export default async function handler(req,res){
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({error:"Method not allowed"})}
 try{
  const response=await fetch("https://github.com/trending?since=daily",{headers:{"User-Agent":"RepoVerse/1.1","Accept":"text/html"},signal:AbortSignal.timeout(5500)});
  if(!response.ok)throw Error("GitHub returned "+response.status);
  const repositories=parseTrending(await response.text());
  if(!repositories.length)throw Error("Trending page format changed or was unavailable");
  res.setHeader("Cache-Control","public, s-maxage=900, stale-while-revalidate=3600");
  return res.status(200).json({repositories,source:"https://github.com/trending?since=daily",retrievedAt:new Date().toISOString()});
 }catch{
  res.setHeader("Cache-Control","no-store");return res.status(503).json({error:"GitHub Trending temporarily unavailable"});
 }
}
