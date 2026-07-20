// OnDamFB Sales Dashboard JavaScript Application Logic

document.addEventListener('DOMContentLoaded', () => {
    // Global variable to hold parsed and cleaned sales data
    let salesData = [];
    
    // Global chart instances for destruction on redraw
    let categoryChart = null;
    let trendChart = null;
    let storeChart = null;
    let productChart = null;
    let dayOfWeekChart = null;
    
    // DOM Elements for Upload flow
    const uploadScreen = document.getElementById('upload-screen');
    const dashboardApp = document.getElementById('dashboard-app');
    const fileInput = document.getElementById('csv-file-input');
    const btnFileSelect = document.getElementById('btn-file-select');
    const btnChangeCsv = document.getElementById('btn-change-csv');
    const lblUpdateTime = document.getElementById('lbl-update-time');
    
    // DOM Elements for Filters
    const storeSelect = document.getElementById('store-select');
    const startDateInput = document.getElementById('start-date');
    const endDateInput = document.getElementById('end-date');
    const categoryFiltersContainer = document.getElementById('category-filters');
    const resetBtn = document.getElementById('reset-filters-btn');
    const dataCountSpan = document.getElementById('data-count');
    
    // KPI Elements
    const totalRevEl = document.getElementById('total-revenue');
    const grossMarginEl = document.getElementById('gross-margin');
    const marginProgressEl = document.getElementById('margin-progress');
    const totalProfitEl = document.getElementById('total-profit');
    const totalQtyEl = document.getElementById('total-qty');
    const avgPriceEl = document.getElementById('avg-price');

    // 1. Upload Event Handling
    btnFileSelect.addEventListener('click', () => {
        fileInput.click();
    });
    
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            parseCSVFile(file);
        }
    });

    btnChangeCsv.addEventListener('click', () => {
        // Switch back to upload landing screen
        dashboardApp.style.display = 'none';
        uploadScreen.style.display = 'flex';
        fileInput.value = ''; // Reset input
    });

    // 2. CSV Parsing & Cleaning Logic
    function parseCSVFile(file) {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: function(results) {
                if (results.data && results.data.length > 0) {
                    processRawData(results.data);
                } else {
                    alert("선택된 CSV 파일에 올바른 데이터가 없습니다.");
                }
            },
            error: function(err) {
                alert("CSV 파일을 읽는 중 오류가 발생했습니다: " + err.message);
            }
        });
    }

    function processRawData(rawData) {
        // Detect keys in a robust way, ignoring case/trim issues
        const firstRow = rawData[0];
        const keys = Object.keys(firstRow);
        
        function getMatchedKey(pattern) {
            return keys.find(k => k.trim().includes(pattern)) || "";
        }
        
        const dateKey = getMatchedKey("일자");
        const storeCodeKey = getMatchedKey("매장코드");
        const storeNameKey = getMatchedKey("매장명");
        const skuKey = getMatchedKey("SKU");
        const prodNameKey = getMatchedKey("상품명");
        const catKey = getMatchedKey("카테고리");
        const priceKey = getMatchedKey("단가");
        const qtyKey = getMatchedKey("수량");
        const revKey = getMatchedKey("매출액");
        const costKey = getMatchedKey("표준원가");
        const profitKey = getMatchedKey("예상매출총이익");
        const statusKey = getMatchedKey("데이터상태");

        // Helper functions for cleaning
        function cleanDate(d) {
            if (!d) return "";
            d = d.trim();
            let match = d.match(/^(\d{4})[-/](\d{2})[-/](\d{2})$/);
            if (match) return `${match[1]}-${match[2]}-${match[3]}`;
            match = d.match(/^(\d{2})\.(\d{2})\.(\d{2})$/);
            if (match) return `20${match[1]}-${match[2]}-${match[3]}`;
            return d;
        }

        function cleanCategory(cat) {
            if (!cat) return "기타";
            let c = cat.trim();
            if (c.includes("단백질 메인") || c.includes("단백질메인") || c === "메인") return "단백질 메인";
            if (c.includes("단백질 도시락") || c.includes("단백질도시락") || c === "도시락") return "단백질 도시락";
            if (c.includes("국·찌개") || c === "국") return "국·찌개";
            if (c.includes("샐러드·반찬") || c === "반찬") return "샐러드·반찬";
            if (c.includes("음료·디저트") || c === "음료") return "음료·디저트";
            return "기타";
        }

        function cleanStatus(s) {
            if (!s) return "기타";
            let val = s.trim();
            if (val.includes("정상")) return "정상";
            if (val.includes("이상치")) return "이상치 확인";
            if (val.includes("누락")) return "매장명 누락";
            return val;
        }

        function cleanNum(val) {
            if (val === undefined || val === null) return 0;
            let num = parseFloat(val.toString().replace(/,/g, ''));
            return isNaN(num) ? 0 : num;
        }

        // Map and clean records
        salesData = rawData.map(row => {
            const statusCleaned = cleanStatus(row[statusKey]);
            const storeNameRaw = row[storeNameKey] ? row[storeNameKey].trim() : "";
            const storeNameCleaned = storeNameRaw === "" ? "미지정 매장" : storeNameRaw;
            
            return {
                date: cleanDate(row[dateKey]),
                storeCode: row[storeCodeKey] ? row[storeCodeKey].trim() : "",
                storeName: storeNameCleaned,
                sku: row[skuKey] ? row[skuKey].trim() : "",
                prodName: row[prodNameKey] ? row[prodNameKey].trim() : "",
                category: cleanCategory(row[catKey]),
                price: cleanNum(row[priceKey]),
                quantity: cleanNum(row[qtyKey]),
                revenue: cleanNum(row[revKey]),
                cost: cleanNum(row[costKey]),
                profit: cleanNum(row[profitKey]),
                status: statusCleaned
            };
        });

        // Initialize Dashboard Configs
        const dates = salesData.map(d => d.date).filter(d => d).sort();
        const minDate = dates[0] || "";
        const maxDate = dates[dates.length - 1] || "";

        startDateInput.min = minDate;
        startDateInput.max = maxDate;
        endDateInput.min = minDate;
        endDateInput.max = maxDate;

        startDateInput.value = minDate;
        endDateInput.value = maxDate;

        // Set Last Update Time based on maxDate
        lblUpdateTime.innerHTML = `<i class="fa-regular fa-clock"></i> 최신 데이터 일자: ${maxDate}`;

        // Switch Screen Views
        uploadScreen.style.display = 'none';
        dashboardApp.style.display = 'flex';

        // Render Dynamic Filters & Stats
        renderCategoryFilters();
        updateDashboard();
    }

    // 3. Dynamic Category Chips Rendering
    function renderCategoryFilters() {
        const categories = [...new Set(salesData.map(d => d.category))];
        categoryFiltersContainer.innerHTML = '';
        categories.forEach(cat => {
            const label = document.createElement('label');
            label.className = 'checkbox-label';
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.value = cat;
            checkbox.checked = true; // select all by default
            checkbox.addEventListener('change', updateDashboard);
            
            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(` ${cat}`));
            categoryFiltersContainer.appendChild(label);
        });
    }

    function formatNumber(num) {
        return Math.round(num).toLocaleString('ko-KR');
    }

    // 4. Filter & Aggregate Logic
    function updateDashboard() {
        if (salesData.length === 0) return;

        const selectedStore = storeSelect.value;
        const startDate = startDateInput.value;
        const endDate = endDateInput.value;
        const selectedStatus = document.querySelector('input[name="data-status"]:checked').value;
        
        // Get selected categories
        const checkedCategories = Array.from(
            categoryFiltersContainer.querySelectorAll('input[type="checkbox"]:checked')
        ).map(cb => cb.value);
        
        // Filter dataset
        const filteredData = salesData.filter(d => {
            const matchStore = (selectedStore === 'all' || d.storeName === selectedStore);
            const matchDate = (d.date >= startDate && d.date <= endDate);
            const matchCategory = checkedCategories.includes(d.category);
            const matchStatus = (selectedStatus === 'all' || d.status === selectedStatus);
            return matchStore && matchDate && matchCategory && matchStatus;
        });
        
        // Update Count label
        dataCountSpan.textContent = filteredData.length.toLocaleString('ko-KR');
        
        // Calculate KPIs
        let totalRevenue = 0;
        let totalCost = 0;
        let totalProfit = 0;
        let totalQuantity = 0;
        
        filteredData.forEach(d => {
            totalRevenue += d.revenue;
            totalCost += d.cost * d.quantity;
            totalProfit += d.profit;
            totalQuantity += d.quantity;
        });
        
        const grossMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
        const avgPrice = totalQuantity > 0 ? totalRevenue / totalQuantity : 0;
        
        // Render KPIs
        totalRevEl.textContent = formatNumber(totalRevenue);
        grossMarginEl.textContent = grossMargin.toFixed(2);
        marginProgressEl.style.width = `${Math.min(100, Math.max(0, grossMargin))}%`;
        totalProfitEl.textContent = formatNumber(totalProfit);
        totalQtyEl.textContent = formatNumber(totalQuantity);
        avgPriceEl.textContent = formatNumber(avgPrice);
        
        // Update dynamic status badge in sidebar footer
        const statusBadge = document.getElementById('status-badge');
        if (statusBadge) {
            statusBadge.className = 'badge';
            if (selectedStatus === '정상') {
                statusBadge.classList.add('badge-success');
                statusBadge.innerHTML = '<i class="fa-solid fa-circle-check"></i> 정상';
            } else if (selectedStatus === '이상치 확인') {
                statusBadge.classList.add('badge-warning');
                statusBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> 이상치';
            } else {
                statusBadge.classList.add('badge-info');
                statusBadge.innerHTML = '<i class="fa-solid fa-database"></i> 전체';
            }
        }
        
        // Redraw charts
        drawCategoryShareChart(filteredData);
        drawDailyTrendChart(filteredData);
        drawStoreComparisonChart(filteredData);
        drawProductRankingChart(filteredData);
        drawDayOfWeekAverageChart(filteredData);
    }
    
    // 5. Chartjs Global Styles (Premium Light Theme)
    Chart.defaults.color = '#64748B'; // 서브 텍스트 (슬레이트 그레이)
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.plugins.tooltip.backgroundColor = '#FFFFFF';
    Chart.defaults.plugins.tooltip.titleColor = '#0F172A'; // 메인 텍스트 (딥 슬레이트)
    Chart.defaults.plugins.tooltip.bodyColor = '#64748B';
    Chart.defaults.plugins.tooltip.borderColor = '#E2E8F0';
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    
    // Theme Colors
    const colors = {
        primary: '#2563EB',          // 로열 블루 (강조/매출)
        primaryAlpha: 'rgba(37, 99, 235, 0.1)',
        success: '#059669',          // 딥 그린 (이익률/긍정)
        successAlpha: 'rgba(5, 150, 105, 0.1)',
        info: '#0284C7',             // 스카이 블루
        infoAlpha: 'rgba(2, 132, 199, 0.1)',
        warning: '#F59E0B',          // Amber
        warningAlpha: 'rgba(245, 158, 11, 0.1)',
        danger: '#EF4444',           // Red
        dangerAlpha: 'rgba(239, 68, 68, 0.1)',
        purple: '#7C3AED',           // Violet
        purpleAlpha: 'rgba(124, 58, 237, 0.1)',
        orange: '#EA580C',
        pink: '#DB2777',
        slate: '#475569'
    };
    
    const chartColors = [
        colors.primary, colors.success, colors.info, 
        colors.purple, colors.warning, colors.orange, colors.pink
    ];

    // ① Doughnut Chart: Category Share
    function drawCategoryShareChart(data) {
        const catMap = {};
        data.forEach(d => {
            catMap[d.category] = (catMap[d.category] || 0) + d.revenue;
        });
        
        const sortedCats = Object.keys(catMap).map(cat => ({
            name: cat,
            val: catMap[cat]
        })).sort((a, b) => b.val - a.val);
        
        const labels = sortedCats.map(c => c.name);
        const values = sortedCats.map(c => c.val);
        
        if (categoryChart) categoryChart.destroy();
        
        const ctx = document.getElementById('categoryShareChart').getContext('2d');
        if (values.length === 0) {
            categoryChart = new Chart(ctx, {
                type: 'doughnut',
                data: { labels: ['데이터 없음'], datasets: [{ data: [1], backgroundColor: [colors.slate] }] },
                options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
            });
            return;
        }
        
        categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: chartColors.slice(0, labels.length),
                    borderWidth: 2,
                    borderColor: '#FFFFFF',
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '55%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            usePointStyle: true,
                            font: { size: 11 }
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const val = context.raw;
                                const percentage = ((val / total) * 100).toFixed(1);
                                return `${context.label}: ${formatNumber(val)}원 (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    // ② Line Chart: Daily Trend
    function drawDailyTrendChart(data) {
        const dateMap = {};
        data.forEach(d => {
            dateMap[d.date] = (dateMap[d.date] || 0) + d.revenue;
        });
        
        const sortedDates = Object.keys(dateMap).sort();
        const values = sortedDates.map(date => dateMap[date]);
        
        if (trendChart) trendChart.destroy();
        
        const ctx = document.getElementById('dailyTrendChart').getContext('2d');
        
        const gradient = ctx.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, 'rgba(37, 99, 235, 0.2)');
        gradient.addColorStop(1, 'rgba(37, 99, 235, 0.0)');
        
        trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: sortedDates,
                datasets: [{
                    label: '일 매출액',
                    data: values,
                    borderColor: colors.primary,
                    borderWidth: 4,
                    pointRadius: sortedDates.length > 60 ? 0 : 3,
                    pointHoverRadius: 8,
                    pointBackgroundColor: colors.primary,
                    fill: true,
                    backgroundColor: gradient,
                    tension: 0.2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index',
                },
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            maxTicksLimit: 12,
                            font: { size: 10 }
                        }
                    },
                    y: {
                        grid: { color: 'rgba(15, 23, 42, 0.05)' },
                        ticks: {
                            font: { size: 10 },
                            callback: function(value) {
                                if (value >= 1e6) return (value / 1e6) + 'M';
                                if (value >= 1e3) return (value / 1e3) + 'K';
                                return value;
                            }
                        }
                    }
                }
            }
        });
    }

    // ③ Group Bar Chart: Store Comparison (Sales & Profit)
    function drawStoreComparisonChart(data) {
        const storeMap = {};
        data.forEach(d => {
            if (!storeMap[d.storeName]) {
                storeMap[d.storeName] = { revenue: 0, profit: 0 };
            }
            storeMap[d.storeName].revenue += d.revenue;
            storeMap[d.storeName].profit += d.profit;
        });
        
        const storeLabels = Object.keys(storeMap);
        const revenues = storeLabels.map(s => storeMap[s].revenue);
        const profits = storeLabels.map(s => storeMap[s].profit);
        
        if (storeChart) storeChart.destroy();
        
        const ctx = document.getElementById('storeComparisonChart').getContext('2d');
        
        storeChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: storeLabels,
                datasets: [
                    {
                        label: '매출액',
                        data: revenues,
                        backgroundColor: colors.primary,
                        borderRadius: 8,
                        maxBarThickness: 60
                    },
                    {
                        label: '예상 이익',
                        data: profits,
                        backgroundColor: colors.success,
                        borderRadius: 8,
                        maxBarThickness: 60
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { boxWidth: 12, font: { size: 11 } }
                    }
                },
                scales: {
                    x: { grid: { display: false } },
                    y: {
                        grid: { color: 'rgba(15, 23, 42, 0.05)' },
                        ticks: {
                            callback: function(value) {
                                if (value >= 1e6) return (value / 1e6) + 'M';
                                return value.toLocaleString('ko-KR');
                            }
                        }
                    }
                }
            }
        });
    }

    // ④ Horizontal Bar Chart: Product Ranking Top 10
    function drawProductRankingChart(data) {
        const prodMap = {};
        data.forEach(d => {
            prodMap[d.prodName] = (prodMap[d.prodName] || 0) + d.revenue;
        });
        
        const sortedProds = Object.keys(prodMap).map(name => ({
            name: name,
            revenue: prodMap[name]
        })).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
        
        const labels = sortedProds.map(p => p.name).reverse();
        const revenues = sortedProds.map(p => p.revenue).reverse();
        
        if (productChart) productChart.destroy();
        
        const ctx = document.getElementById('productRankingChart').getContext('2d');
        
        productChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: '총 매출액',
                    data: revenues,
                    backgroundColor: colors.info,
                    borderRadius: 6,
                    maxBarThickness: 28
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(15, 23, 42, 0.05)' },
                        ticks: {
                            callback: function(value) {
                                if (value >= 1e6) return (value / 1e6) + 'M';
                                return value.toLocaleString('ko-KR');
                            }
                        }
                    },
                    y: {
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    }
                }
            }
        });
    }

    // ⑤ Vertical Bar Chart: Day of Week Average Revenue
    function drawDayOfWeekAverageChart(data) {
        const dailyRevenue = {};
        data.forEach(d => {
            dailyRevenue[d.date] = (dailyRevenue[d.date] || 0) + d.revenue;
        });

        const stats = Array.from({ length: 7 }, () => ({ sum: 0, count: 0 }));
        Object.keys(dailyRevenue).forEach(dateStr => {
            const dObj = new Date(dateStr);
            const dayIdx = dObj.getDay();
            stats[dayIdx].sum += dailyRevenue[dateStr];
            stats[dayIdx].count += 1;
        });

        const weekdayOrder = [1, 2, 3, 4, 5, 6, 0];
        const weekdayNames = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
        
        const labels = weekdayNames;
        const values = weekdayOrder.map(idx => {
            const stat = stats[idx];
            return stat.count > 0 ? stat.sum / stat.count : 0;
        });

        if (dayOfWeekChart) dayOfWeekChart.destroy();

        const ctx = document.getElementById('dayOfWeekAverageChart').getContext('2d');

        dayOfWeekChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: '요일별 평균 매출액',
                    data: values,
                    backgroundColor: colors.purple,
                    borderRadius: 8,
                    maxBarThickness: 65
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `평균 매출액: ${formatNumber(context.raw)}원`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false }
                    },
                    y: {
                        grid: { color: 'rgba(15, 23, 42, 0.05)' },
                        ticks: {
                            callback: function(value) {
                                if (value >= 1e6) return (value / 1e6) + 'M';
                                return value.toLocaleString('ko-KR');
                            }
                        }
                    }
                }
            }
        });
    }

    // 6. Interactive Preset Buttons
    const presetButtons = document.querySelectorAll('.preset-btn');
    presetButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            presetButtons.forEach(b => b.classList.remove('active'));
            e.currentTarget.classList.add('active');
            
            const dates = salesData.map(d => d.date).filter(d => d).sort();
            const minDate = dates[0] || "";
            const maxDate = dates[dates.length - 1] || "";
            
            const days = e.currentTarget.getAttribute('data-days');
            if (days && maxDate) {
                const max = new Date(maxDate);
                const min = new Date(max);
                min.setDate(max.getDate() - parseInt(days) + 1);
                
                const formatYmd = (dateObj) => {
                    const y = dateObj.getFullYear();
                    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
                    const d = String(dateObj.getDate()).padStart(2, '0');
                    return `${y}-${m}-${d}`;
                };
                
                startDateInput.value = formatYmd(min);
                endDateInput.value = maxDate;
            } else {
                startDateInput.value = minDate;
                endDateInput.value = maxDate;
            }
            updateDashboard();
        });
    });

    document.getElementById('btn-all-dates').setAttribute('data-days', '');

    // Reset Filters Button
    resetBtn.addEventListener('click', () => {
        storeSelect.value = 'all';
        
        const dates = salesData.map(d => d.date).filter(d => d).sort();
        const minDate = dates[0] || "";
        const maxDate = dates[dates.length - 1] || "";
        
        startDateInput.value = minDate;
        endDateInput.value = maxDate;
        
        const normalRadio = document.querySelector('input[name="data-status"][value="정상"]');
        if (normalRadio) normalRadio.checked = true;
        
        const checkboxes = categoryFiltersContainer.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach(cb => cb.checked = true);
        
        presetButtons.forEach(b => b.classList.remove('active'));
        document.getElementById('btn-all-dates').classList.add('active');
        
        updateDashboard();
    });

    // Store & Custom Date range change trigger
    storeSelect.addEventListener('change', updateDashboard);
    
    const statusRadioButtons = document.querySelectorAll('input[name="data-status"]');
    statusRadioButtons.forEach(radio => {
        radio.addEventListener('change', updateDashboard);
    });
    
    startDateInput.addEventListener('change', () => {
        presetButtons.forEach(b => b.classList.remove('active'));
        updateDashboard();
    });
    
    endDateInput.addEventListener('change', () => {
        presetButtons.forEach(b => b.classList.remove('active'));
        updateDashboard();
    });
});
