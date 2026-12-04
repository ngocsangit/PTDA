import { z } from 'zod';

// Việt hóa các thông báo lỗi mặc định của Zod. Schema nào tự đặt message thì message đó được ưu tiên.
z.config({
  customError: (issue) => {
    switch (issue.code) {
      case 'invalid_type':
        return issue.input === undefined ? 'Trường này là bắt buộc' : 'Kiểu dữ liệu không hợp lệ';
      case 'too_small':
        return issue.origin === 'string'
          ? `Cần ít nhất ${issue.minimum} ký tự`
          : `Giá trị tối thiểu là ${issue.minimum}`;
      case 'too_big':
        return issue.origin === 'string' ? `Tối đa ${issue.maximum} ký tự` : `Giá trị tối đa là ${issue.maximum}`;
      case 'invalid_format':
        return 'Định dạng không hợp lệ';
      case 'invalid_value':
        return 'Giá trị không hợp lệ';
      default:
        return undefined; // dùng thông báo mặc định
    }
  },
});
