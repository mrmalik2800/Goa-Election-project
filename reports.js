let voters=[];
let current=[];

async function loadReport(){

voters=await fetchVoters();

current=[...voters];

generateReport();

}

loadReport();

function generateReport(){

let type=document.getElementById("reportType").value;

let name=document.getElementById("searchName").value.toLowerCase();

let house=document.getElementById("searchHouse").value.trim();

current=voters.filter(v=>{

let ok=true;

if(type=="With Us")

ok=ok&&v.Leaning=="With Us";

if(type=="Without Us")

ok=ok&&v.Leaning=="Without Us";

if(type=="Neutral")

ok=ok&&v.Leaning=="Neutral";

if(type=="FLAG")

ok=ok&&v.Flag=="Yes";

if(type=="FOLLOW")

ok=ok&&v.Follow_Up=="Yes";

if(name!="")

ok=ok&&v.Name.toLowerCase().includes(name);

if(house!="")

ok=ok&&String(v["House No"]).trim()==house;

return ok;

});

renderTable();

summary();

}

function summary(){

document.getElementById("totalRecords").innerHTML=current.length;

document.getElementById("withCount").innerHTML=current.filter(v=>v.Leaning=="With Us").length;

document.getElementById("neutralCount").innerHTML=current.filter(v=>v.Leaning=="Neutral").length;

document.getElementById("withoutCount").innerHTML=current.filter(v=>v.Leaning=="Without Us").length;

}

function renderTable(){

let tbody=document.querySelector("#reportTable tbody");

tbody.innerHTML="";

current.forEach(v=>{

tbody.innerHTML+=`

<tr>

<td>${v.Name}</td>

<td>${v["House No"]}</td>

<td>${v.Villages}</td>

<td>${v["Booth no."]}</td>

<td>${v.Gender}</td>

<td>${v.Age}</td>

<td>${v.Leaning}</td>

<td>${v.Flag||""}</td>

<td>${v.Follow_Up||""}</td>

<td>${v.Remarks||""}</td>

</tr>

`;

});

}

function exportCSV(){

let csv=[];

let rows=document.querySelectorAll("#reportTable tr");

rows.forEach(function(row){

let cols=row.querySelectorAll("td,th");

let arr=[];

cols.forEach(function(col){

arr.push(col.innerText);

});

csv.push(arr.join(","));

});

let blob=new Blob([csv.join("\n")],{type:"text/csv"});

let a=document.createElement("a");

a.href=URL.createObjectURL(blob);

a.download="Election_Report.csv";

a.click();

}