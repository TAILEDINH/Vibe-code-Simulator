# IDLE VIBE CODE SIMULATOR — GDD V0.1

**Tài liệu thiết kế game sơ khai | Bản làm việc để review**

> AI makes it faster. Skills make it better.  
> AI giúp bạn làm nhanh hơn. Kỹ năng giúp bạn làm tốt hơn.

**Trạng thái:** Concept / Pre-production  
**Tên game:** Tên làm việc, chưa chốt  
**Phiên bản:** 0.1  
**Mục đích:** Thống nhất tầm nhìn, core loop, hệ thống chính và phạm vi prototype.

---

## 1. TỔNG QUAN DỰ ÁN

Idle Vibe Code Simulator là game mô phỏng quản lý kết hợp Idle Tycoon. Người chơi bắt đầu như một cá nhân làm dự án công nghệ nhỏ, sử dụng AI để biến ý tưởng thành sản phẩm, đồng thời học những kỹ năng cần thiết để cải thiện chất lượng. Từ một góc làm việc đơn sơ, người chơi phát triển thành studio, startup rồi doanh nghiệp công nghệ có danh mục sản phẩm và đội ngũ AI Agent vận hành.

> **DESIGN PILLAR**  
> Định vị cốt lõi: Một game về việc xây dựng sản phẩm và doanh nghiệp bằng AI, nhưng nhấn mạnh rằng AI không thay thế kiến thức, tư duy và khả năng đánh giá của con người.

| Hạng mục | Định hướng V0.1 |
| --- | --- |
| Tên làm việc | Idle Vibe Code Simulator (chưa chốt thương hiệu) |
| Thể loại | Management Simulation + Idle Tycoon + Light Strategy |
| Trải nghiệm | Single-player; không yêu cầu người chơi viết code thật |
| Fantasy | Từ người làm dự án một mình trở thành người điều hành một đế chế sản phẩm số |
| Đối tượng | Người thích game quản lý, phát triển, tối ưu; người tò mò về AI và công nghệ |
| Nền tảng | Chưa chốt: cần kiểm chứng PC, mobile hoặc đa nền tảng |
| Phong cách hình ảnh | Định hướng ban đầu: stylized, thân thiện, có cá tính; tránh giao diện kỹ thuật khô cứng |
| Mô hình phiên chơi | Có thể chơi chủ động theo phiên ngắn, đồng thời có tiến trình idle khi rời game |

Tài liệu này là GDD sơ khai V0.1 để thống nhất tầm nhìn, vòng lặp và phạm vi thử nghiệm. Đây chưa phải đặc tả kỹ thuật hoặc bảng cân bằng cuối cùng. Những lựa chọn chưa được kiểm chứng sẽ được đánh dấu là “mở”.

## 2. TẦM NHÌN VÀ THÔNG ĐIỆP

### 2.1. Vision Statement

> AI makes it faster. Skills make it better.  
> AI giúp bạn làm nhanh hơn. Kỹ năng giúp bạn làm tốt hơn.

Game cho người chơi trải nghiệm hành trình biến ý tưởng thành sản phẩm, rồi biến sản phẩm thành doanh nghiệp. AI giúp rút ngắn khoảng cách giữa ý tưởng và bản prototype, nhưng sản phẩm tốt vẫn đòi hỏi hiểu biết về thiết kế, kỹ thuật, sản phẩm, kiểm thử và kinh doanh.

### 2.2. Thông điệp mà gameplay phải truyền tải

- Có ý tưởng không đồng nghĩa với việc biết cách biến ý tưởng thành sản phẩm hữu ích.

- AI có thể tạo ra kết quả nhanh, nhưng kết quả đầu tiên thường cần được kiểm tra, định hướng và cải thiện.

- Người có kiến thức sẽ biết đặt câu hỏi tốt hơn, nhận ra lỗi sớm hơn và sử dụng AI hiệu quả hơn.

- Học tập và thực hành là một khoản đầu tư tạo ra năng lực lâu dài.

- Khi doanh nghiệp lớn lên, người chơi học cách tuyển dụng, phân công và xây dựng quy trình thay vì tự làm mọi việc.

### 2.3. Nguyên tắc thể hiện thông điệp

Không biến trò chơi thành bài giảng hoặc bài kiểm tra lập trình. Thông điệp phải xuất hiện tự nhiên qua kết quả dự án, phản hồi khách hàng, báo cáo chất lượng và những quyết định của người chơi. Game không chế giễu người mới; game cho thấy người mới có thể tiến bộ nhờ học hỏi và thực hành.

> **DESIGN PILLAR**  
> Nguyên tắc bắt buộc: Skill Development là trụ cột gameplay, không phải tính năng phụ có thể loại bỏ để tiết kiệm phạm vi.

## 3. TRỤ CỘT THIẾT KẾ

| Trụ cột | Ý nghĩa trong gameplay | Tiêu chí kiểm tra |
| --- | --- | --- |
| 1. AI là công cụ khuếch đại | AI tăng tốc độ thực thi, nhưng năng lực người chơi quyết định khả năng định hướng và đánh giá. | AI mạnh không tự động bảo đảm sản phẩm tốt. |
| 2. Học để tiến bộ | Học, thực hành và thuê chuyên gia đều có tác động rõ đến chất lượng và khả năng kiểm soát. | Người chơi nhận ra vì sao sản phẩm yếu và có con đường cải thiện cụ thể. |
| 3. Sản phẩm là trung tâm | Doanh thu đến từ sản phẩm có người dùng, không chỉ từ thao tác click hoặc nâng cấp máy. | Mỗi sản phẩm có chất lượng, khách hàng, chi phí và vòng đời riêng. |
| 4. Từ tự làm đến ủy quyền | Đầu game trực tiếp xử lý; giữa game phối hợp Agent; cuối game thiết kế hệ thống vận hành. | Tự động hóa mở rộng lựa chọn chứ không xóa toàn bộ quyết định thú vị. |
| 5. Dễ tiếp cận, có chiều sâu | Không cần biết lập trình thật; hệ thống được trình bày bằng lựa chọn dễ hiểu nhưng có trade-off. | Người mới hiểu được mục tiêu, người chơi sâu có thể tối ưu. |
| 6. Hài hước có chủ đích | Bug, yêu cầu mơ hồ, AI hiểu sai và sự cố công ty tạo ra tình huống đáng nhớ. | Sự hài hước không làm game trở nên ngẫu nhiên hoặc bất công. |

Mọi tính năng mới phải củng cố ít nhất một trụ cột. Nếu một tính năng chỉ tăng số lượng menu hoặc chỉ tạo thêm thao tác mà không tạo quyết định thú vị, nên hoãn hoặc loại bỏ.

## 4. ĐỐI TƯỢNG VÀ TRẢI NGHIỆM NGƯỜI CHƠI

### 4.1. Người chơi mục tiêu

- Người thích idle, tycoon, management sim và cảm giác phát triển từ nhỏ thành lớn.

- Người tò mò về AI, startup, làm ứng dụng và quy trình tạo sản phẩm.

- Người không có nền tảng lập trình nhưng muốn trải nghiệm việc điều hành một studio công nghệ.

### 4.2. Cảm xúc mong muốn

- Đầu game: tò mò, thử nghiệm, đôi chút lúng túng và vui vì tự tay ra mắt sản phẩm đầu tiên.

- Giữa game: tự tin hơn nhờ học được kỹ năng, biết lựa chọn Agent và quản lý nhiều dự án.

- Cuối game: thỏa mãn khi nhìn thấy hệ thống do mình xây dựng vận hành, nhưng vẫn có quyết định chiến lược cần đưa ra.

### 4.3. Trải nghiệm không mong muốn

- Không ép người chơi học lập trình thực tế hoặc đọc đoạn code dài.

- Không biến game thành màn hình spreadsheet dày đặc chỉ số.

- Không khiến AI trở thành nút bấm “win” hoặc biến kỹ năng thành grind vô nghĩa.

- Không phạt nặng người chơi vì rời game; idle phải hỗ trợ nhịp chơi linh hoạt.

## 5. CORE GAMEPLAY LOOP

Vòng lặp chủ đạo: Chọn cơ hội → Lập kế hoạch → Giao việc cho AI → Đánh giá kết quả → Học hoặc cải thiện → Phát hành → Vận hành sản phẩm → Tái đầu tư.

| Bước | Hành động của người chơi | Kết quả / quyết định |
| --- | --- | --- |
| 1. Chọn dự án | Xem yêu cầu khách hàng, độ khó, ngân sách, thời hạn và cơ hội thị trường. | Chọn dự án phù hợp năng lực và mục tiêu hiện tại. |
| 2. Xác định phạm vi | Chọn tính năng, mức chất lượng mục tiêu và ưu tiên. | Phạm vi lớn tăng tiềm năng nhưng tốn thời gian/chi phí và rủi ro. |
| 3. Phân công | Chọn AI Agent, công cụ và quy trình; quyết định tự làm phần nào. | Tốc độ, chi phí, độ phù hợp và rủi ro khác nhau. |
| 4. Tạo prototype | AI tạo phiên bản đầu tiên dựa trên yêu cầu và năng lực hiện có. | Có kết quả để kiểm tra; không mặc định hoàn hảo. |
| 5. Đánh giá & cải thiện | Đọc báo cáo, kiểm tra lỗi, học kỹ năng, thuê chuyên gia hoặc yêu cầu Agent làm lại. | Người chơi xử lý điểm yếu quan trọng nhất trong giới hạn nguồn lực. |
| 6. Phát hành | Chọn thời điểm và mức độ hoàn thiện để ra mắt. | Nhận doanh thu, danh tiếng và phản hồi theo chất lượng. |
| 7. Vận hành | Theo dõi người dùng, chi phí server, bảo trì, cập nhật và marketing. | Sản phẩm tạo thu nhập định kỳ nhưng cần được chăm sóc. |
| 8. Mở rộng | Tái đầu tư vào kỹ năng, Agent, cơ sở vật chất và danh mục sản phẩm. | Mở khóa dự án và quy mô cao hơn. |

### 5.1. Quyết định cốt lõi

Mỗi dự án tạo ra các trade-off: phát hành sớm để có dòng tiền hay học và sửa để tăng chất lượng; thuê Agent đắt tiền hay tự làm; thêm tính năng hay giữ phạm vi nhỏ; marketing mạnh hay cải thiện sản phẩm trước.

### 5.2. Vai trò của idle

Sản phẩm đã phát hành tiếp tục tạo doanh thu và phát sinh chi phí khi người chơi offline. Idle là phần thưởng cho việc xây dựng danh mục sản phẩm và hệ thống vận hành tốt, không phải nguồn tiền vô điều kiện. Tiến trình offline cần có giới hạn và có thể mở rộng bằng nâng cấp.

## 6. HỆ THỐNG HỌC KỸ NĂNG – TRỤ CỘT BẮT BUỘC

### 6.1. Mục tiêu hệ thống

Cho người chơi thấy kỹ năng cá nhân giúp họ hiểu vấn đề, đưa ra yêu cầu rõ ràng, đánh giá đầu ra AI và cải thiện sản phẩm. Kỹ năng không đơn giản là điểm cộng chất lượng; chúng mở ra lựa chọn tốt hơn, giảm rủi ro và tăng khả năng kiểm soát.

### 6.2. Năm nhóm kỹ năng

| Nhóm | Kỹ năng thành phần gợi ý | Tác động gameplay |
| --- | --- | --- |
| Design | UI Design, UX Design, Visual Design, Interaction Design | Cải thiện tính dễ dùng, tính nhất quán, bố cục và sức hấp dẫn trực quan. |
| Technical | Programming Fundamentals, Architecture, Debugging, Testing/QA, Performance, Security | Giảm lỗi, cải thiện độ ổn định, khả năng bảo trì và mở rộng. |
| Product | Research, Requirement Analysis, Prototyping, Product Management | Chọn đúng vấn đề, định nghĩa phạm vi và tính năng phù hợp nhu cầu. |
| Business | Market Analysis, Marketing, Pricing, Customer Management | Tìm khách hàng, định giá, tăng chuyển đổi và duy trì người dùng. |
| AI Workflow | Prompting, Agent Orchestration, Model Selection, Workflow Automation | Giao việc rõ hơn, phối hợp Agent, kiểm soát đầu ra và tự động hóa. |

### 6.3. Cách học

- Khóa học: tiêu tốn tiền và thời gian; phù hợp để mở khóa nền tảng hoặc tăng tiến độ học.

- Thực hành qua dự án: tích lũy kinh nghiệm khi xử lý đúng loại vấn đề; là con đường học gắn với gameplay nhất.

- Mentorship/chuyên gia: trả phí để tăng tốc học hoặc xử lý dự án cần chất lượng cao.

- Workshop/chứng chỉ: hoạt động theo mốc tiến trình, có thể mở khóa cơ hội hoặc dự án chuyên biệt.

### 6.4. Learning by Doing

Khi người chơi thường xuyên gặp vấn đề UX, báo cáo cần chỉ ra tác động của UX và gợi ý con đường cải thiện. Người chơi có thể học khóa UX, làm dự án luyện tập hoặc thuê chuyên gia. Sau đó, những dự án liên quan mở thêm lựa chọn, giảm sai sót hoặc tăng chất lượng có thể đạt được.

### 6.5. Thiết kế phản hồi học tập

Phản hồi phải cụ thể và có thể hành động. Tránh thông báo chung như “sản phẩm chưa tốt”. Ví dụ: “Người dùng khó tìm chức năng chính vì luồng điều hướng chưa rõ” hoặc “Tính năng mới làm tăng lỗi ở các màn hình cũ”. Báo cáo không cần dạy kiến thức chuyên sâu, nhưng phải giúp người chơi hiểu mối liên hệ giữa nguyên nhân và kết quả.

### 6.6. Nguyên tắc cân bằng

- Không bắt người chơi tự học cả năm nhóm kỹ năng mới được tiến triển. Có thể thuê chuyên gia hoặc giao việc cho Agent để bù một phần thiếu hụt.

- Kỹ năng cao không bảo đảm thành công; nó tăng khả năng đưa ra quyết định đúng và giảm rủi ro.

- AI mạnh có thể thực hiện nhanh nhưng vẫn cần yêu cầu rõ ràng, kiểm tra và quy trình phù hợp.

- Đường tiến bộ phải nhìn thấy được: kỹ năng mới mở lựa chọn mới, báo cáo tốt hơn hoặc giảm lỗi cụ thể.

> **DESIGN PILLAR**  
> Thiết kế quan trọng: AI mạnh + kỹ năng thấp = tốc độ cao nhưng khó kiểm soát; AI cơ bản + kỹ năng cao = kết quả tốt hơn nhưng thường chậm; kỹ năng cao + AI phù hợp = hiệu quả và chất lượng tốt nhất.

## 7. AI AGENT VÀ QUY TRÌNH LÀM VIỆC

### 7.1. Vai trò của Agent

AI Agent là đơn vị nhân lực mô phỏng trong game, không phải kết nối AI thật. Mỗi Agent có vai trò, thế mạnh, tốc độ, độ tin cậy, chi phí và đặc điểm riêng. Người chơi chọn Agent phù hợp với dự án và học cách điều phối chúng.

| Vai trò Agent | Chuyên môn | Trade-off có thể có |
| --- | --- | --- |
| Builder / Developer | Xây dựng tính năng và tích hợp | Nhanh nhưng có thể tạo nợ kỹ thuật nếu phạm vi hoặc yêu cầu không rõ. |
| UI Designer | Bố cục và giao diện | Tốt về trực quan nhưng cần Product/UX định hướng. |
| QA Tester | Kiểm thử, tìm lỗi và regression | Tốn thêm thời gian nhưng giảm rủi ro sau phát hành. |
| Researcher | Nghiên cứu người dùng và thị trường | Tăng hiểu biết trước dự án nhưng có chi phí và độ trễ. |
| DevOps / Maintainer | Triển khai, server, hiệu năng và bảo trì | Giảm sự cố vận hành nhưng cần ngân sách duy trì. |
| Marketer | Tiếp thị, chiến dịch và tăng trưởng | Tăng nhận diện nhưng có thể lãng phí ngân sách nếu product-market fit thấp. |

### 7.2. Thuộc tính Agent

- Specialty: nhóm việc Agent làm tốt.

- Speed: tốc độ hoàn thành công việc.

- Reliability: độ ổn định và khả năng ít tạo lỗi.

- Cost: chi phí thuê hoặc vận hành.

- Compatibility: mức độ phối hợp với Agent khác hoặc quy trình.

- Quirk: đặc điểm cá tính tạo tình huống vui, nhưng không được khiến thất bại trở nên tùy tiện.

### 7.3. Điều phối và tự động hóa

Đầu game, người chơi giao từng việc. Khi học AI Workflow và mở khóa công cụ, người chơi có thể tạo quy trình mẫu: Research → Prototype → QA → Release. Tự động hóa cần điều kiện rõ ràng, ngân sách và ngưỡng chất lượng. Người chơi vẫn có thể đặt điểm duyệt thủ công cho các bước rủi ro cao.

### 7.4. Nguyên tắc thiết kế

Không biến Agent thành các thẻ chỉ số giống nhau. Vai trò phải khác biệt rõ và tạo quyết định phân công. Số lượng Agent tăng dần theo progression; tránh mở quá nhiều vai trò trong MVP.

## 8. DỰ ÁN, SẢN PHẨM VÀ CHẤT LƯỢNG

### 8.1. Loại dự án

- Website giới thiệu / landing page: độ phức tạp thấp, phù hợp làm quen.

- Ứng dụng tiện ích / productivity: cần UX và độ ổn định.

- Cửa hàng trực tuyến: cần UX, thanh toán mô phỏng, bảo mật và vận hành.

- Ứng dụng di động: nhiều yêu cầu về hiệu năng, trải nghiệm và tương thích.

- SaaS / dịch vụ thuê bao: cần khả năng bảo trì, bảo mật, giữ chân khách hàng.

- Game nhỏ: cần thiết kế trải nghiệm, kiểm thử và cân bằng riêng; có thể mở khóa ở giai đoạn sau.

### 8.2. Các chiều chất lượng

| Chỉ số | Ý nghĩa | Kỹ năng ảnh hưởng chính |
| --- | --- | --- |
| Functionality | Các tính năng có hoạt động đúng không | Technical, Product |
| Visual Design | Giao diện có đẹp và nhất quán không | Design |
| User Experience | Người dùng có dễ hiểu và dễ thao tác không | Design, Product |
| Stability | Sản phẩm có lỗi, crash hoặc sự cố không | Technical, QA |
| Performance | Tốc độ và khả năng đáp ứng | Technical, DevOps |
| Security | Mức độ an toàn trong các tình huống mô phỏng | Technical |
| Product Fit | Sản phẩm có giải quyết đúng nhu cầu không | Product, Research |
| Maintainability | Dễ cập nhật và sửa đổi về sau | Technical, Architecture |

### 8.3. Cách xác định chất lượng

Chất lượng dự án được tính từ nhiều yếu tố: độ khó dự án, độ rõ của yêu cầu, năng lực Agent, kỹ năng liên quan của người chơi, thời gian/budget, quy trình QA và một phần biến động sự kiện. Công thức cụ thể để cân bằng ở giai đoạn prototype; GDD không khóa hệ số ở V0.1.

Kỹ năng không trực tiếp biến điểm 40 thành 100 một cách thần kỳ. Kỹ năng giúp người chơi chọn phạm vi đúng, nhận ra nguyên nhân, mở lựa chọn sửa chữa tốt hơn và giảm xác suất phát sinh lỗi.

### 8.4. Báo cáo sau dự án

Sau prototype và sau phát hành, người chơi nhận báo cáo dễ đọc: điểm mạnh, điểm yếu, nguyên nhân, tác động đến người dùng và gợi ý hành động. Báo cáo cần ưu tiên 1–3 vấn đề quan trọng nhất, tránh bắn ra quá nhiều cảnh báo.

### 8.5. Quyết định phát hành

Người chơi có thể phát hành sớm, tiếp tục sửa hoặc giảm phạm vi. Phát hành sớm giúp có doanh thu và phản hồi sớm nhưng có thể giảm danh tiếng, tăng hoàn tiền/churn hoặc tăng chi phí hỗ trợ. Chờ hoàn thiện tốn thêm thời gian và chi phí cơ hội.

## 9. BUSINESS, IDLE ECONOMY VÀ VÒNG ĐỜI SẢN PHẨM

### 9.1. Nguồn thu

- Phí hoàn thành dự án theo hợp đồng.

- Doanh thu định kỳ từ sản phẩm đã phát hành (thuê bao, quảng cáo mô phỏng hoặc giấy phép sử dụng).

- Hợp đồng lớn, đối tác và cơ hội đặc biệt khi danh tiếng tăng.

### 9.2. Chi phí

- Chi phí Agent và nhân sự.

- Server, công cụ, văn phòng và thiết bị.

- Marketing, hỗ trợ khách hàng và bảo trì.

- Đào tạo, mentorship và nghiên cứu.

### 9.3. Vòng đời sản phẩm

Mỗi sản phẩm có lượng người dùng, mức hài lòng, danh tiếng, chi phí vận hành và trạng thái bảo trì. Sản phẩm có chất lượng tốt và đúng nhu cầu có khả năng tăng người dùng. Sản phẩm bị bỏ bê có thể tăng lỗi, giảm hài lòng, mất người dùng hoặc phát sinh sự cố.

### 9.4. Cân bằng idle

- Offline income dựa trên hiệu suất sản phẩm và hệ thống, trừ chi phí vận hành.

- Thời gian offline được giới hạn ở mức ban đầu và có thể nâng cấp; con số cụ thể cần playtest.

- Khi quay lại, game tóm tắt thu nhập, chi phí, sự kiện và vấn đề cần xử lý.

- Không để người chơi bị phá sản chỉ vì offline ngắn; cảnh báo và cơ chế bảo vệ phải rõ ràng.

### 9.5. Nguyên tắc economy

Chỉ dùng một tiền tệ chính ở MVP. Danh tiếng và tiến độ kỹ năng là giá trị tiến trình, không cần biến mọi chỉ số thành một loại tiền riêng. Cần tránh lạm phát số quá sớm, tránh nâng cấp chỉ tăng hệ số vô nghĩa và bảo đảm mỗi khoản đầu tư có tác động dễ hiểu.

## 10. PROGRESSION: TỪ FREELANCER ĐẾN TECH EMPIRE

| Giai đoạn | Fantasy | Mở khóa và trọng tâm |
| --- | --- | --- |
| 1. Freelancer | Một người, một laptop, ngân sách thấp | Dự án nhỏ, kỹ năng cơ bản, tự giao việc và kiểm tra kết quả. |
| 2. Micro Studio | Có góc làm việc và một vài Agent | Nhiều dự án, khóa học, chuyên gia, sản phẩm đầu tiên tạo doanh thu. |
| 3. AI Startup | Có văn phòng, nhóm chuyên môn và danh mục sản phẩm | Điều phối Agent, marketing, QA, bảo trì và tự động hóa cơ bản. |
| 4. Scale-up | Nhiều nhóm và sản phẩm tăng trưởng | Quy trình nhiều bước, dự án phức tạp, server và quản lý danh mục. |
| 5. Tech Empire | Tập đoàn công nghệ với hệ thống tự vận hành | Chiến lược danh mục, nghiên cứu, sản phẩm lớn và tự động hóa sâu. |

Tiến trình không nên mở khóa chỉ bằng cách tích đủ tiền. Các mốc cần kết hợp quy mô kinh doanh, chất lượng sản phẩm, danh tiếng và những năng lực đã phát triển. Ví dụ: để nhận hợp đồng SaaS lớn, công ty cần đạt yêu cầu về QA, bảo mật hoặc năng lực vận hành.

### 10.1. Ba lớp phát triển song song

- Personal Growth: kỹ năng và khả năng ra quyết định của người chơi.

- Company Growth: văn phòng, thiết bị, Agent, quy trình và danh tiếng.

- Product Growth: người dùng, chất lượng, doanh thu và vòng đời các sản phẩm.

## 11. SỰ KIỆN VÀ TÌNH HUỐNG HÀI HƯỚC

Sự kiện tạo cá tính và câu chuyện cho công ty, nhưng phải phản ánh hệ thống gameplay. Sự kiện có thể tích cực, tiêu cực hoặc trung tính; tránh phụ thuộc hoàn toàn vào may rủi.

| Tình huống | Ví dụ | Quyết định người chơi |
| --- | --- | --- |
| AI hiểu sai yêu cầu | Người chơi yêu cầu app quản lý chi tiêu, AI tạo giao diện theo dõi… chi tiêu của thú cưng. | Sửa prompt, làm rõ requirement hoặc chấp nhận prototype hài hước. |
| Agent xung đột | Hai Agent dùng cấu trúc khác nhau khiến tích hợp chậm. | Chọn người điều phối, chuẩn hóa workflow hoặc thay Agent. |
| Sản phẩm viral | Một tiện ích nhỏ bất ngờ được chia sẻ rộng. | Tăng server, hỗ trợ người dùng hoặc tận dụng cơ hội marketing. |
| Bug sau cập nhật | Tính năng mới làm hỏng chức năng cũ. | Rollback, hotfix hoặc mở rộng QA. |
| Server quá tải | Lượng người dùng tăng nhanh hơn dự kiến. | Nâng cấp hạ tầng hoặc tạm kiểm soát tăng trưởng. |
| Khách hàng đổi yêu cầu | Khách muốn thêm chức năng gần deadline. | Tính phí thay đổi, giảm phạm vi hoặc chấp nhận trễ. |

Các tình huống “AI làm điều ngớ ngẩn” nên là nội dung tạo tiếng cười, không phải cơ chế phá hoại ngẫu nhiên. Người chơi luôn cần có cách phản ứng hợp lý.

## 12. CƠ SỞ VẬT CHẤT VÀ KHÔNG GIAN CÔNG TY

Không gian phát triển cần thể hiện rõ quy mô công ty. Trong giai đoạn đầu, người chơi nâng cấp góc làm việc; về sau mở khu vực và phòng ban.

| Khu vực | Vai trò gameplay | Ưu tiên |
| --- | --- | --- |
| Workstation | Năng suất cá nhân và khả năng chạy dự án | MVP |
| Learning Corner | Khóa học và hoạt động phát triển kỹ năng | MVP |
| AI Lab | Mở khóa model/tool và thử nghiệm workflow | Sau MVP |
| QA Room | Nâng cấp kiểm thử và giảm lỗi | MVP đơn giản |
| Server Room | Dung lượng, hiệu năng và chi phí vận hành | MVP đơn giản |
| Marketing Office | Chiến dịch và tăng trưởng người dùng | Sau MVP |
| Research Lab | Nghiên cứu cơ hội và sản phẩm mới | Late game |

Trang trí có thể tạo cảm giác sở hữu và cá tính, nhưng không nên trở thành hệ thống tốn phạm vi nếu không hỗ trợ gameplay. Trong MVP chỉ cần vài nâng cấp nhìn thấy được, có tác động rõ.

## 13. UI/UX VÀ CÁC MÀN HÌNH CHÍNH

| Màn hình | Thông tin trọng tâm | Hành động chính |
| --- | --- | --- |
| Company Dashboard | Tiền, danh tiếng, thu nhập idle, cảnh báo quan trọng | Xem tình trạng công ty và việc cần ưu tiên |
| Project Board | Cơ hội, độ khó, ngân sách, deadline | Nhận và chọn dự án |
| Project Workbench | Yêu cầu, Agent, tiến độ, chất lượng, lựa chọn sửa | Phân công và ra quyết định |
| Learning Center | Kỹ năng, khóa học, thực hành, chuyên gia | Đầu tư phát triển bản thân |
| Product Portfolio | Sản phẩm, người dùng, doanh thu, chi phí, sức khỏe | Cập nhật, bảo trì, marketing hoặc ngừng sản phẩm |
| Agent Management | Vai trò, kỹ năng, chi phí, tải công việc | Thuê, nâng cấp và phân công Agent |
| Office / Automation | Khu vực, nâng cấp, workflow | Mở rộng cơ sở và tự động hóa |
| Project Report | Điểm mạnh/yếu, nguyên nhân và gợi ý | Quyết định học, sửa hoặc phát hành |

### 13.1. Nguyên tắc UI

- Ưu tiên hình ảnh, biểu tượng, trạng thái và phản hồi trực quan; chỉ số quan trọng mới hiển thị thường trực.

- Không hiển thị tất cả chỉ số cùng lúc. Dùng lớp thông tin: tổng quan trước, chi tiết khi người chơi mở.

- Mỗi báo cáo chỉ nêu 1–3 vấn đề quan trọng nhất và một hành động gợi ý.

- Dùng hình ảnh sản phẩm/không gian để thể hiện tiến bộ thay vì chỉ tăng con số.

- Giữ thao tác đơn giản; những hệ thống sâu hơn mở dần theo tiến trình.

## 14. ART DIRECTION VÀ ÂM THANH

### 14.1. Hướng hình ảnh sơ bộ

Định hướng V0.1 là thế giới công nghệ thân thiện, có chất “cozy startup” và một chút hài hước. Không gian và nhân vật cần dễ nhận diện ở kích thước nhỏ. UI nên rõ ràng, hiện đại nhưng không giống dashboard doanh nghiệp thực tế.

- Tránh sci-fi quá lạnh hoặc cyberpunk nặng nếu làm mất cảm giác gần gũi của hành trình khởi nghiệp.

- Tránh phong cách stock icon hoặc dashboard AI chung chung; mỗi khu vực và Agent cần có cá tính.

- Sự phát triển công ty nên được thể hiện trực quan: từ bàn làm việc đơn lẻ tới studio đông đúc, server room và trụ sở lớn.

### 14.2. Animation và âm thanh

- Animation ngắn, rõ, tạo cảm giác hoạt động: Agent làm việc, tiến độ dự án, sản phẩm ra mắt, người dùng tăng.

- Sự kiện hài hước dùng biểu cảm và timing; không lạm dụng popup hoặc hiệu ứng gây nhiễu.

- Âm thanh phản hồi cho hoàn thành, phát hành, nâng cấp và cảnh báo; nhạc nền cần hỗ trợ chơi lâu mà không mệt.

Góc nhìn camera, tỷ lệ màn hình, mức độ chi tiết và nền tảng đồ họa vẫn là quyết định mở.

## 15. MVP – PHẠM VI BẢN CHƠI THỬ ĐẦU TIÊN

> **DESIGN PILLAR**  
> Mục tiêu MVP không phải mô phỏng toàn bộ ngành công nghệ. Mục tiêu là chứng minh vòng lặp “AI tạo nhanh → sản phẩm chưa hoàn hảo → người chơi học và cải thiện → sản phẩm tốt hơn → công ty phát triển” có vui và có động lực lặp lại.

### 15.1. Nội dung đề xuất cho MVP

| Hệ thống | Phạm vi MVP |
| --- | --- |
| Một công ty | Bắt đầu từ góc làm việc cá nhân; có một số nâng cấp trực quan. |
| Dự án | 3 nhóm dự án đầu: landing page, productivity app, online store đơn giản. |
| Sản phẩm | Khoảng 8–12 biến thể/mục tiêu dự án để tạo lý do chơi lại. |
| Kỹ năng | 5 nhóm kỹ năng có mặt từ sớm; mỗi nhóm có 2–3 mốc tiến bộ dễ hiểu. |
| Học tập | Khóa học, thực hành qua dự án và thuê chuyên gia ở dạng đơn giản. |
| AI Agent | 3–4 vai trò ban đầu: Builder, UI Designer, QA, Researcher hoặc Maintainer. |
| Chất lượng | Functionality, Visual Design, UX, Stability và Product Fit; các chỉ số khác có thể gộp/ẩn. |
| Kinh doanh | Phí dự án + doanh thu định kỳ từ sản phẩm; có chi phí vận hành cơ bản. |
| Idle | Tạo thu nhập offline có giới hạn; màn hình tổng kết khi quay lại. |
| Sự kiện | 3–5 sự kiện có kiểm soát, mỗi sự kiện gắn với một lựa chọn xử lý. |
| Progression | Freelancer → Micro Studio; chưa cần làm Tech Empire hoàn chỉnh. |

### 15.2. Ngoài phạm vi MVP

- Kết nối AI API hoặc cho người chơi viết code thực tế.

- Multiplayer, marketplace giữa người chơi hoặc cạnh tranh trực tuyến.

- Hệ thống IPO, mua bán công ty, cổ phiếu và tập đoàn đa ngành.

- Hàng chục Agent với cá tính và hàng trăm kỹ năng.

- Mô phỏng bảo mật/DevOps chuyên sâu hoặc hệ thống tài chính doanh nghiệp phức tạp.

- Monetization, quảng cáo và IAP chưa cần khóa ở bản thử nghiệm.

### 15.3. Tiêu chí MVP thành công

- Người chơi hiểu AI không tự đảm bảo chất lượng chỉ sau một dự án đầu tiên.

- Người chơi có ít nhất một lần chủ động học hoặc thuê chuyên gia để cải thiện điểm yếu.

- Kỹ năng mới tạo khác biệt có thể quan sát được ở dự án tiếp theo.

- Người chơi có động lực phát hành sản phẩm thứ hai và tái đầu tư vào công ty.

- Idle income hỗ trợ tiến trình nhưng không thay thế quyết định chủ động.

- Vòng lặp có thể chơi lại và có nhiều lựa chọn hợp lý, không chỉ một chiến lược tối ưu duy nhất.

## 16. RỦI RO THIẾT KẾ VÀ CÁCH GIẢM THIỂU

| Rủi ro | Tác động | Cách xử lý |
| --- | --- | --- |
| Quá nhiều hệ thống | MVP phình to, khó hoàn thành | Giữ một vòng lặp hoàn chỉnh và cắt late-game khỏi MVP. |
| Skill tree thành grind | Người chơi học vì bị ép chứ không thấy ý nghĩa | Gắn kỹ năng với lỗi cụ thể, dự án thực tế và lựa chọn mới. |
| AI mạnh lấn át kỹ năng | Thông điệp cốt lõi thất bại | AI tăng tốc; kỹ năng tăng khả năng định hướng/kiểm soát; cần cân bằng rõ. |
| Quá nhiều chỉ số | UI khó hiểu, cảm giác spreadsheet | Chỉ hiển thị chỉ số liên quan đến quyết định hiện tại. |
| Idle làm mất tương tác | Người chơi chỉ chờ tiền | Idle là phần thưởng từ sản phẩm; sự kiện và nâng cấp mở quyết định mới. |
| Sự kiện ngẫu nhiên gây bất công | Người chơi mất tiến trình vì may rủi | Cho tín hiệu cảnh báo, cách xử lý và mức thiệt hại có thể kiểm soát. |
| Sản phẩm chỉ khác tên | Dự án không tạo cảm giác đa dạng | Mỗi loại dự án nhấn vào nhóm chất lượng và rủi ro khác nhau. |

## 17. CÁC QUYẾT ĐỊNH CÒN MỞ

Các mục dưới đây chưa được khóa trong V0.1. Nên giải quyết trước khi đầu tư vào production dài hạn, nhưng không cần chặn prototype nếu có thể tạo một bản thử trung lập nền tảng.

| Quyết định | Các hướng cần cân nhắc | Đề xuất tạm thời |
| --- | --- | --- |
| Nền tảng | PC, mobile, hoặc đa nền tảng | Chưa chốt; ưu tiên xác định bằng prototype UI và nhịp chơi. |
| Góc nhìn | Top-down/isometric, side view, 2D UI-centric | Prototype bằng layout đơn giản trước khi khóa art/camera. |
| Phong cách | 2D, 2.5D hoặc 3D stylized | Ưu tiên dễ đọc, dễ mở rộng và sản xuất nội dung. |
| Nhịp idle | Idle nhẹ hay offline progression mạnh | Idle hỗ trợ nhưng không thay thế quản lý chủ động. |
| Độ sâu simulator | Casual, mid-core hay management sâu | Bắt đầu ở mức dễ tiếp cận, mở thêm chiều sâu dần. |
| Tên game | Idle Vibe Code Simulator, Vibe Code Tycoon, Idle Vibe Coder... | Giữ tên làm việc; kiểm tra thương hiệu sau. |
| Mô hình kinh doanh | Premium, free-to-play, ads/IAP | Không quyết định trước khi xác định platform và trải nghiệm. |
| Thời lượng phiên | Phiên ngắn hay dài | Thiết kế để hỗ trợ cả phiên ngắn và phiên tối ưu dài hơn. |

### 17.1. Những câu hỏi cần chốt sau khi review V0.1

- Game hướng PC trước hay mobile trước?

- Người chơi điều khiển một nhân vật trong văn phòng hay chủ yếu quản lý qua UI?

- Idle có phải trụ cột ngang hàng với simulator, hay là lớp hỗ trợ progression?

- Mức độ hài hước/chaotic nên chiếm bao nhiêu so với cảm giác startup cozy?

- Người chơi có trực tiếp phát triển kỹ năng đến cuối game, hay dần chuyển vai trò sang tuyển chuyên gia và quản lý tổ chức?

## 18. KẾ HOẠCH KIỂM CHỨNG PROTOTYPE

| Bước | Xây dựng | Câu hỏi cần trả lời |
| --- | --- | --- |
| Prototype A – Core Loop | Một dự án, một Agent, prototype, báo cáo chất lượng và phát hành. | Việc tạo sản phẩm rồi phát hiện thiếu sót có vui và dễ hiểu không? |
| Prototype B – Learning | Thêm 2–3 kỹ năng, khóa học và thực hành. | Người chơi có tự nguyện học để cải thiện kết quả không? |
| Prototype C – Idle Product | Thêm người dùng, doanh thu định kỳ, chi phí server và offline summary. | Sản phẩm có tạo cảm giác tài sản lâu dài hay chỉ là số tiền thụ động? |
| Vertical Slice | Một đoạn progression từ Freelancer đến Micro Studio, có UI/visual hoàn chỉnh ở mức đại diện. | Các hệ thống có kết nối thành một trải nghiệm nhất quán không? |

### 18.1. Chỉ số playtest nên quan sát

- Người chơi có hiểu nguyên nhân sản phẩm đầu tiên chưa tốt không?

- Người chơi có biết phải cải thiện kỹ năng nào và vì sao không?

- Người chơi có cảm thấy học tập là phần thưởng/đầu tư chứ không phải hình phạt không?

- Người chơi có phân biệt được vai trò của kỹ năng, Agent và công cụ không?

- Người chơi có hứng thú quay lại để xử lý sản phẩm đang vận hành không?

- Có giai đoạn nào chỉ chờ tiền hoặc lặp thao tác mà không có quyết định không?

## 19. TÓM TẮT HƯỚNG THIẾT KẾ V0.1

> Đừng xây một game nói rằng AI có thể làm mọi thứ thay bạn. Hãy xây một game cho người chơi thấy họ có thể làm được nhiều hơn khi biết cách sử dụng AI.

Idle Vibe Code Simulator là hành trình phát triển đồng thời của con người, sản phẩm và doanh nghiệp. Người chơi bắt đầu với ý tưởng và công cụ cơ bản; học cách xác định vấn đề, thiết kế, xây dựng, kiểm thử và đưa sản phẩm ra thị trường; sau đó dùng năng lực đã tích lũy để tuyển Agent, tự động hóa và mở rộng.

Thành công cuối cùng không đến từ việc sở hữu AI mạnh nhất, mà từ việc xây dựng được một hệ thống biết kết hợp đúng con người, kỹ năng, công cụ và quy trình.

> **DESIGN PILLAR**  
> Ưu tiên sản xuất tiếp theo: tạo prototype chứng minh được mối liên hệ giữa Skill Development và Product Quality trước khi mở rộng hệ thống tycoon.
