const { query } = require('../../config/database');
const ApiError = require('../../utils/apiError');

const createTemplate = async (data) => {
  const itemsJson = typeof data.items === 'object' ? JSON.stringify(data.items) : data.items;

  const result = await query(
    `INSERT INTO dbo.tbl_ChecklistTemplates (title, jobType, assetCategory, items)
     OUTPUT INSERTED.*
     VALUES (@title, @jobType, @assetCategory, @items)`,
    {
      title: data.title,
      jobType: data.jobType || 'AMC_SERVICE',
      assetCategory: data.assetCategory || 'AC',
      items: itemsJson
    }
  );

  return result.recordset[0];
};

const getTemplates = async (queryParams = {}) => {
  let whereClause = 'WHERE 1=1';
  const params = {};

  if (queryParams.jobType) {
    whereClause += ' AND jobType = @jobType';
    params.jobType = queryParams.jobType;
  }
  if (queryParams.assetCategory) {
    whereClause += ' AND assetCategory = @assetCategory';
    params.assetCategory = queryParams.assetCategory;
  }
  if (queryParams.isActive !== undefined && queryParams.isActive !== '') {
    whereClause += ' AND isActive = @isActive';
    params.isActive = queryParams.isActive === 'true' || queryParams.isActive === '1' ? 1 : 0;
  }

  const result = await query(`SELECT * FROM dbo.tbl_ChecklistTemplates ${whereClause} ORDER BY id DESC`, params);
  return result.recordset;
};

const getTemplateById = async (templateId) => {
  const result = await query(`SELECT * FROM dbo.tbl_ChecklistTemplates WHERE id = @templateId`, { templateId });
  if (result.recordset.length === 0) {
    throw ApiError.notFound(`Checklist template ID ${templateId} not found`);
  }
  const template = result.recordset[0];
  template.items = JSON.parse(template.items || '[]');
  return template;
};

const updateTemplate = async (templateId, data) => {
  await getTemplateById(templateId);

  const updates = [];
  const params = { templateId };

  if (data.title !== undefined) { updates.push('title = @title'); params.title = data.title; }
  if (data.jobType !== undefined) { updates.push('jobType = @jobType'); params.jobType = data.jobType; }
  if (data.assetCategory !== undefined) { updates.push('assetCategory = @assetCategory'); params.assetCategory = data.assetCategory; }
  if (data.items !== undefined) {
    updates.push('items = @items');
    params.items = typeof data.items === 'object' ? JSON.stringify(data.items) : data.items;
  }
  if (data.isActive !== undefined) { updates.push('isActive = @isActive'); params.isActive = data.isActive ? 1 : 0; }

  if (updates.length > 0) {
    updates.push('updatedAt = GETDATE()');
    await query(`UPDATE dbo.tbl_ChecklistTemplates SET ${updates.join(', ')} WHERE id = @templateId`, params);
  }

  return await getTemplateById(templateId);
};

module.exports = {
  createTemplate,
  getTemplates,
  getTemplateById,
  updateTemplate
};
