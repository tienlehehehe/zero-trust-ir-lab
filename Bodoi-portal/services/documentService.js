class DocumentService {

    constructor() {
        this.documents = [
            {
                id: 1,
                name: 'Employee Handbook',
                allowedRoles: [
                    'employee',
                    'hr',
                    'finance',
                    'admin'
                ],
                content: `
Employee Handbook

Welcome to ABC Portal.

This document contains company policies,
working hours and code of conduct.
                `
            },
            {
                id: 2,
                name: 'Salary Policy',
                allowedRoles: [
                    'hr',
                    'admin'
                ],
                content: `
Salary Policy

Salary bands
Bonus policies
Compensation rules
                `
            },
            {
                id: 3,
                name: 'Financial Report',
                allowedRoles: [
                    'finance',
                    'admin'
                ],
                content: `
Financial Report

Revenue: $1,000,000
Expenses: $750,000
Profit: $250,000
                `
            }
        ];
    }

    async getDocuments() {
        return this.documents;
    }

    async getDocumentById(id) {
        return this.documents.find(
            doc => doc.id === Number(id)
        );
    }
}

module.exports = new DocumentService();
