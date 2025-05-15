export async function findMaxSalary() {
  
    const salary = await Salaries.findOne({
      group: ['empNo', 'fromDate'],
      attributes: ['empNo', 'fromDate', [sequelize.fn('max', sequelize.col('salary')), 'maxSalary']],
      order: [[sequelize.col('maxSalary'), 'desc']],
      // limit: 1,
      include: [
        {
          model: Employees,
          include: [
            {
              model: Salaries,
            },
            {
              model: Titles,
            },
            {
              model: Departments,
              as: 'joinedDepartments',
            },
            {
              model: Departments,
              as: 'joinedAsManagerDepartments',
            },
          ],
        },
      ],
}