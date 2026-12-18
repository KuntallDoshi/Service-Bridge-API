/**
 * Standard API Success Response Helper
 */
class ApiResponse {
  static success(res, message = 'Success', data = null, meta = null, statusCode = 200) {
    const response = {
      success: true,
      message,
      ...(data !== null && { data }),
      ...(meta !== null && { meta })
    };

    return res.status(statusCode).json(response);
  }

  static created(res, message = 'Resource created successfully', data = null, meta = null) {
    return ApiResponse.success(res, message, data, meta, 201);
  }

  static noContent(res) {
    return res.status(204).send();
  }
}

module.exports = ApiResponse;
