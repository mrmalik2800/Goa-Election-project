let voters=[];
let boothChart;

async function init(){

voters=await fetchVoters();

loadBooths();

dashboard();

}

init();

function dashboard(){

document.getElementById("totalBooths").innerHTML=
new Set(voters.map(v=>v["Booth no."])).size;

document.getElementById("totalFamilies").innerHTML=
new Set(voters.map(v=>v["House No"])).size;

document.getElementById("flagged").innerHTML=
voters.filter(v=>v.Flag=="Yes").length;

document.getElementById("follow").innerHTML=
voters.filter(v=>v.Follow_Up=="Yes").length;

}

function loadBooths(){

let booths=[
...new Set(voters.map(v=>v["Booth no."]))
].sort();

let select=document.getElementById("boothSelect");

booths.forEach(function(b){

select.innerHTML+=
`<option value="${b}">${b}</option>`;

});

select.onchange=showBooth;

}

function showBooth(){

let booth=document.getElementById("boothSelect").value;

let data=voters.filter(
v=>String(v["Booth no."])===String(booth)
);

drawChart(data);

showFamilies(data);

}

function drawChart(data){

let withUs=data.filter(v=>v.Leaning=="With Us").length;

let neutral=data.filter(v=>v.Leaning=="Neutral").length;

let without=data.filter(v=>v.Leaning=="Without Us").length;

if(boothChart){

boothChart.destroy();

}

boothChart=new Chart(

document.getElementById("boothSupportChart"),

{

type:"doughnut",

data:{

labels:[

"With Us",

"Neutral",

"Without Us"

],

datasets:[{

data:[

withUs,

neutral,

without

],

backgroundColor:[

"#28a745",

"#ffc107",

"#dc3545"

]

}]

},

options:{

responsive:true,

maintainAspectRatio:false

}

}

);

}

function showFamilies(data){

let container=document.getElementById("boothFamilies");

container.innerHTML="";

let houses={};

data.forEach(function(v){

let h=String(v["House No"]).trim();

if(!houses[h]){

houses[h]=[];

}

houses[h].push(v);

});

Object.keys(houses).forEach(function(h){

let family=houses[h];

let html=`

<div class="family-card">

<h3>

🏠 House ${h}

</h3>

<p>

Members :

${family.length}

</p>

<table>

<tr>

<th>Name</th>

<th>Age</th>

<th>Gender</th>

<th>Support</th>

</tr>

`;

family.forEach(function(p){

let badge="🟡";

if(p.Leaning=="With Us")
badge="🟢";

if(p.Leaning=="Without Us")
badge="🔴";

html+=`

<tr>

<td>${p.Name}</td>

<td>${p.Age}</td>

<td>${p.Gender}</td>

<td>${badge} ${p.Leaning}</td>

</tr>

`;

});

html+=`

</table>

</div>

`;

container.innerHTML+=html;

});

}