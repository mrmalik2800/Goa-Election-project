let voters=[];

let villageChart;

// ==============================

async function loadVillage(){

voters=await fetchVoters();

dashboard();

loadVillages();

}

loadVillage();

// ==============================

function dashboard(){

document.getElementById("totalVillages").innerHTML=

new Set(voters.map(v=>v.Villages)).size;

document.getElementById("familyCount").innerHTML=

new Set(voters.map(v=>v["House No"])).size;

document.getElementById("neutralCount").innerHTML=

voters.filter(v=>v.Leaning=="Neutral").length;

document.getElementById("againstCount").innerHTML=

voters.filter(v=>v.Leaning=="Without Us").length;

}

// ==============================

function loadVillages(){

let villages=[

...new Set(voters.map(v=>v.Villages))

].sort();

let select=document.getElementById("villageSelect");

villages.forEach(function(v){

select.innerHTML+=

`<option value="${v}">${v}</option>`;

});

select.onchange=showVillage;

}

// ==============================

function showVillage(){

let village=document.getElementById("villageSelect").value;

let data=voters.filter(

v=>v.Villages===village

);

drawChart(data);

render(data);

}

// ==============================

function drawChart(data){

let withUs=data.filter(v=>v.Leaning=="With Us").length;

let neutral=data.filter(v=>v.Leaning=="Neutral").length;

let against=data.filter(v=>v.Leaning=="Without Us").length;

if(villageChart)

villageChart.destroy();

villageChart=new Chart(

document.getElementById("villageChart"),

{

type:"pie",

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

against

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

// ==============================

function render(data){

let div=document.getElementById("villageData");

div.innerHTML="";

if(data.length==0){

div.innerHTML="<h3>No Data Found</h3>";

return;

}

let houses={};

data.forEach(function(v){

let h=String(v["House No"]).trim();

if(!houses[h])

houses[h]=[];

houses[h].push(v);

});

Object.keys(houses).forEach(function(h){

let members=houses[h];

let html=`

<div class="family-card">

<h2>

🏠 House ${h}

</h2>

<p>

Family Members : ${members.length}

</p>

<table>

<tr>

<th>Name</th>

<th>Age</th>

<th>Gender</th>

<th>Support</th>

</tr>

`;

members.forEach(function(p){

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

<br>

<button

class="btn btn-blue"

onclick="window.print()">

🖨 Print

</button>

</div>

`;

div.innerHTML+=html;

});

}