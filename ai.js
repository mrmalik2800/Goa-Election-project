let voters = [];
let aiOverviewChart = null;

async function loadAI(){
    voters = await fetchVoters();
    calculateAI();
}

loadAI();

function calculateAI(){
    let families = new Set();
    let strong = 0;
    let swing = 0;
    let risk = 0;

    let tbody = document.querySelector("#priorityTable tbody");
    tbody.innerHTML = "";

    voters.forEach(v => {
        families.add(v["House No"]);

        let priority = "LOW";

        if (v.Leaning === "With Us") {
            strong++;
            priority = "LOW";
        } else if (v.Leaning === "Neutral") {
            swing++;
            priority = "MEDIUM";
        } else {
            risk++;
            priority = "HIGH";
        }

        if (priority !== "LOW") {
            tbody.innerHTML += `
                <tr>
                    <td>${v.Name}</td>
                    <td>${v.Villages}</td>
                    <td>${v["House No"]}</td>
                    <td>${v.Leaning}</td>
                    <td>${priority}</td>
                </tr>
            `;
        }
    });

    document.getElementById("familyCount").innerHTML = families.size;
    document.getElementById("strongSupport").innerHTML = strong;
    document.getElementById("swing").innerHTML = swing;
    document.getElementById("risk").innerHTML = risk;

    recommend();
    chart(strong, swing, risk);
}

function recommend(){
    let txt = "";
    let neutral = voters.filter(v => v.Leaning == "Neutral").length;
    let without = voters.filter(v => v.Leaning == "Without Us").length;

    if (without > neutral) {
        txt = `
            <h2 style="color:red;">Campaign Required</h2>
            <p>Large number of voters are against. Focus door-to-door campaign.</p>
        `;
    } else {
        txt = `
            <h2 style="color:green;">Good Position</h2>
            <p>Focus on Neutral voters. Maintain existing supporters.</p>
        `;
    }

    document.getElementById("recommendation").innerHTML = txt;
}

function chart(a, b, c){
    let canvas = document.getElementById("aiChart");
    if (!canvas) return;
    if (aiOverviewChart) aiOverviewChart.destroy();

    aiOverviewChart = new Chart(canvas, {
        type: "bar",
        data: {
            labels: ["Support", "Neutral", "Against"],
            datasets: [{
                label: "Voters",
                data: [a, b, c],
                backgroundColor: ["#28a745", "#ffc107", "#dc3545"]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });
}
