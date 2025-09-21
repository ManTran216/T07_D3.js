(() => {    
    const width = 450, height = 250, margin = { top: 10, right: 30, bottom: 20, left: 30 };

    document.addEventListener("DOMContentLoaded", () => {
        if (!Array.isArray(data) || data.length === 0) return console.error("Dữ liệu trống!");

        console.log("Dữ liệu đã load:", data);

        const data_processed = data.map(d => ({
            "Tháng": `T ${d["Thời gian tạo đơn"].split("-")[1]}`,
            "Nhóm hàng": `[${d["Mã nhóm hàng"]}] ${d["Tên nhóm hàng"]}`,
            "Mặt hàng": `[${d["Mã mặt hàng"]}] ${d["Tên mặt hàng"]}`,
            "Mã đơn hàng": d["Mã đơn hàng"]
        }));

        const totalOrdersByGroupMonth = {};
        const itemOrdersByGroupMonth = {};

        data_processed.forEach(({ "Nhóm hàng": group, "Mặt hàng": item, "Tháng": month, "Mã đơn hàng": orderID }) => {
            if (!totalOrdersByGroupMonth[group]) totalOrdersByGroupMonth[group] = {};
            if (!totalOrdersByGroupMonth[group][month]) totalOrdersByGroupMonth[group][month] = new Set();
            totalOrdersByGroupMonth[group][month].add(orderID);

            const key = `${group}|||${item}|||${month}`;
            if (!itemOrdersByGroupMonth[key]) itemOrdersByGroupMonth[key] = new Set();
            itemOrdersByGroupMonth[key].add(orderID);
        });

        const probabilityData = {};
        Object.keys(itemOrdersByGroupMonth).forEach(key => {
            const [group, item, month] = key.split("|||");

            if (!probabilityData[group]) probabilityData[group] = [];
            probabilityData[group].push({
                "Tháng": month,
                "Mặt hàng": item,
                "Nhóm hàng": group,
                "Xác suất": itemOrdersByGroupMonth[key].size / totalOrdersByGroupMonth[group][month].size
            });
        });

        Object.values(probabilityData).forEach(data => {
            data.sort((a, b) => parseInt(a["Tháng"].split(" ")[1]) - parseInt(b["Tháng"].split(" ")[1]));
        });

        const chartContainer = d3.select("#Q10");
        chartContainer.html("");

        chartContainer.style("display", "grid")
            .style("grid-template-columns", "repeat(3, 1fr)")
            .style("gap", "3px")
            .style("justify-content", "center");

        // Tạo tooltip nếu chưa có
        let tooltip = d3.select("#tooltip");
        if (tooltip.empty()) {
            tooltip = d3.select("body").append("div")
                .attr("id", "tooltip")
                .style("position", "absolute")
                .style("background", "rgba(0, 0, 0, 0.8)")
                .style("color", "white")
                .style("padding", "8px")
                .style("border-radius", "5px")
                .style("font-size", "12px")
                .style("pointer-events", "none")
                .style("display", "none");
        }

        Object.entries(probabilityData).forEach(([group, data]) => {
            const div = chartContainer.append("div")
                .style("display", "inline-block")
                .style("margin", "3px")
                .style("vertical-align", "top");

            div.append("h3").text(group).style("text-align", "center").style("font-size", "14px").style("color", "#00b5b2");

            const svg = div.append("svg")
                .attr("width", width)
                .attr("height", height);

            const chart = svg.append("g")
                .attr("transform", `translate(${margin.left},${margin.top})`);

            const x = d3.scalePoint()
                .domain([...new Set(data.map(d => d["Tháng"]))])
                .range([0, width - margin.left - margin.right])
                .padding(0.5);

            const minY = d3.min(data, d => d["Xác suất"]);
            const maxY = d3.max(data, d => d["Xác suất"]);

            const y = d3.scaleLinear()
                .domain([minY, maxY]).nice()
                .range([height - margin.top - margin.bottom, 0]);


            chart.append("g")
                .attr("transform", `translate(0,${height - margin.top - margin.bottom})`)
                .call(d3.axisBottom(x))
                .style("font-size", "10px");

            chart.append("g")
                .call(d3.axisLeft(y).tickFormat(d3.format(".0%")).ticks(5))
                .style("font-size", "10px");

            const items = [...new Set(data.map(d => d["Mặt hàng"]))];
            const color = d3.scaleOrdinal(d3.schemeTableau10);

            items.forEach(item => {
                const itemData = data.filter(d => d["Mặt hàng"] === item);
                const line = d3.line()
                    .x(d => x(d["Tháng"]))
                    .y(d => y(d["Xác suất"]));

                chart.append("path")
                    .datum(itemData)
                    .attr("fill", "none")
                    .attr("stroke", color(item))
                    .attr("stroke-width", 2)
                    .attr("d", line);
            });

            chart.selectAll(".dot")
                .data(data)
                .enter()
                .append("circle")
                .attr("class", "dot")
                .attr("cx", d => x(d["Tháng"]))
                .attr("cy", d => y(d["Xác suất"]))
                .attr("r", 2)
                .attr("fill", d => color(d["Mặt hàng"]))
                .on("mouseover", function (event, d) {
                    const sameMonthItems = data
                        .filter(x => x["Nhóm hàng"] === d["Nhóm hàng"] && x["Tháng"] === d["Tháng"])
                        .sort((a, b) => d3.descending(a["Xác suất"], b["Xác suất"]));
                    const rows = sameMonthItems.map(x =>
                        `<div style="margin:0;">${x["Mặt hàng"]} ${(x["Xác suất"] * 100).toFixed(1)}%</div>`
                    ).join("");
                    tooltip.style("display", "block")
                        .html(`<div style="margin-bottom:4px;"><strong>${d["Tháng"]}</strong></div>${rows}`);
                })
                .on("mousemove", function(event) {
                    tooltip.style("left", (event.pageX + 10) + "px")
                        .style("top", (event.pageY - 20) + "px");
                })
                .on("mouseleave", function() {
                    tooltip.style("display", "none");
                });
        });
    });
})();
